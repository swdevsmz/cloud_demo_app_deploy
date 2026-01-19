# CDK作成プロンプト

現在のディレクトリに、以下の要件でAWS CDK (TypeScript) プロジェクトとアプリケーションのひな形を作成してください。

【アーキテクチャ要件】

1. インフラ (CDK):
   - VPC: **コスト最優先**で構成してください。
     - NAT Gatewayは**作成しないでください**（維持費が高額なため）。
     - コンテナはパブリックサブネットに配置し、Public IPを割り当てる構成にしてください（これならNAT不要でEgress通信が可能）。
   - ECS Cluster: Fargateを使用しますが、**Fargate Spot** (FARGATE_SPOT) を積極的に利用する設定にしてください。
   - ALB: 必要ですが、デモ用として最小構成にしてください。
   - IAM: 必要なTask Execution Role
   - ECR Repository: アプリケーションイメージ用 (ライフサイクルポリシーを設定し、古いイメージを自動削除して容量を節約してください)
   - ログ: CloudWatch Logsへの出力 (保存期間を1日に設定)
   - **デプロイ高速化設定**:
     - ALBヘルスチェック: `interval` を 10秒、`healthyThresholdCount` を 2 に設定し、起動判定を最短にしてください。
     - Fargateデプロイ: `minHealthyPercent` を 0 に設定し、古いタスクの終了を待たずに即座に置換を開始するようにしてください。
     - 登録解除遅延: `deregistrationDelay` を 5秒程度に設定し、削除時間を短縮してください。

【出力・アクション】

- 現在のディレクトリ配下に `output` ディレクトリを作成し、その中に成果物を出力してください。
- MCPの `aws-iac` サーバーを活用し、AWS CDKのベストプラクティスに沿ったコードを作成してください。
- `output/lib/stack.ts` などのCDKコードを作成してください。
- `lib/stack.ts` などのCDKコードを作成してください。
