import { Controller, Get, Post, Body } from '@nestjs/common';
import { AppService } from './app.service';

@Controller('api')
export class AppController {
  constructor(private readonly appService: AppService) { }

  @Get('todos')
  getTodos() {
    return this.appService.getTodos();
  }

  @Post('todos')
  addTodo(@Body('title') title: string) {
    return this.appService.addTodo(title);
  }
}
