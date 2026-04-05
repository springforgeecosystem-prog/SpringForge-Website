import { Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { SubscriptionService } from './subscription.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Request } from 'express';

@Controller('subscription')
@UseGuards(JwtAuthGuard)
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Get('status')
  getStatus(@Req() req: Request) {
    return this.subscriptionService.getStatus((req as any).user.id);
  }

  @Post('usage/increment')
  incrementUsage(@Req() req: Request) {
    return this.subscriptionService.incrementUsage((req as any).user.id);
  }

  @Post('create-checkout-session')
  createCheckout(@Req() req: Request) {
    const user = (req as any).user;
    return this.subscriptionService.createCheckoutSession(user.id, user.email);
  }

  @Post('cancel')
  cancelSubscription(@Req() req: Request) {
    return this.subscriptionService.cancelSubscription((req as any).user.id);
  }
}
