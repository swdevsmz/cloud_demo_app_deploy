import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ecs_patterns from 'aws-cdk-lib/aws-ecs-patterns';
import * as ecr from 'aws-cdk-lib/aws-ecr';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as iam from 'aws-cdk-lib/aws-iam';

export class OutputStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // 1. ECR Repository
    // コスト削減: 古いイメージを自動削除
    const repository = new ecr.Repository(this, 'DemoAppRepository', {
      repositoryName: 'react-nestjs-demo-app',
      removalPolicy: cdk.RemovalPolicy.DESTROY, // スタック削除時にリポジトリも削除
      autoDeleteImages: true, // 中身があっても強制削除 (CleanUp用)
      lifecycleRules: [
        {
          rulePriority: 1,
          description: 'Keep last 5 images',
          maxImageCount: 5,
        },
      ],
    });

    // 2. VPC
    // コスト最優先: NAT Gatewayを作成せず、パブリックサブネットのみで構成
    const vpc = new ec2.Vpc(this, 'DemoAppVpc', {
      maxAzs: 2, // 可用性最低限
      natGateways: 0, // NAT Gatewayなし (コスト削減の要)
      subnetConfiguration: [
        {
          cidrMask: 24,
          name: 'Public',
          subnetType: ec2.SubnetType.PUBLIC,
        },
      ],
    });

    // 3. ECS Cluster
    const cluster = new ecs.Cluster(this, 'DemoAppCluster', {
      vpc,
      containerInsights: false, // コスト削減: Container Insights無効
      enableFargateCapacityProviders: true, // Fargate Spot有効化のため
    });

    // 4. CloudWatch Logs
    const logGroup = new logs.LogGroup(this, 'DemoAppLogGroup', {
      logGroupName: '/ecs/react-nestjs-demo',
      retention: logs.RetentionDays.ONE_DAY, // コスト削減: 1日保持
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // 5. ALB
    const lb = new elbv2.ApplicationLoadBalancer(this, 'DemoAppALB', {
      vpc,
      internetFacing: true,
    });

    // 6. Fargate Task Definition
    const taskDefinition = new ecs.FargateTaskDefinition(this, 'DemoAppTaskDef', {
      memoryLimitMiB: 512, // 最小構成
      cpu: 256, // 最小構成
    });

    // デプロイ前に podman build & push を手動で行うか、CI/CDで完結させる必要があります。
    const container = taskDefinition.addContainer('WebContainer', {
      image: ecs.ContainerImage.fromEcrRepository(repository, 'latest'),
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: 'demo-app',
        logGroup,
      }),
      environment: {
        // 必要に応じて環境変数を追加
      },
    });

    container.addPortMappings({
      containerPort: 3000, // NestJS + React listening port
      protocol: ecs.Protocol.TCP,
    });

    // ECRへのPull権限付与
    repository.grantPull(taskDefinition.taskRole);

    // 7. Fargate Service
    const service = new ecs.FargateService(this, 'DemoAppService', {
      cluster,
      taskDefinition,
      desiredCount: 1, // 最小構成
      assignPublicIp: true, // NATなしVPCのため、Public IPが必要 (これがないとイメージPullできない)
      capacityProviderStrategies: [
        {
          capacityProvider: 'FARGATE_SPOT', // コスト削減: Spotインスタンス利用
          weight: 100,
        },
      ],
      // コスト削減: 最小ヘルスチェック猶予
      healthCheckGracePeriod: cdk.Duration.seconds(60),
    });

    // 8. ALB Settings
    const listener = lb.addListener('PublicListener', {
      port: 80,
      open: true,
    });

    listener.addTargets('ECS', {
      port: 80,
      targets: [service],
      healthCheck: {
        path: '/', // ヘルスチェックパス
        interval: cdk.Duration.seconds(60),
      },
      deregistrationDelay: cdk.Duration.seconds(10), // 高速デプロイ・削除のため
    });

    // Output
    new cdk.CfnOutput(this, 'LoadBalancerDNS', {
      value: lb.loadBalancerDnsName,
    });

    new cdk.CfnOutput(this, 'ECRRepositoryURI', {
      value: repository.repositoryUri,
    });

    new cdk.CfnOutput(this, 'ClusterName', {
      value: cluster.clusterName,
    });

    new cdk.CfnOutput(this, 'ServiceName', {
      value: service.serviceName,
    });
  }
}
