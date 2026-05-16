import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { PluginModule } from './plugin/plugin.module';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { FeedbackModule } from './feedback/feedback.module';
import { HealthModule } from './health/health.module';
import { SubscriptionModule } from './subscription/subscription.module';
import { StripeModule } from './stripe/stripe.module';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    PluginModule,
    AdminModule,
    FeedbackModule,
    HealthModule,
    SubscriptionModule,
    StripeModule,
  ],
})
export class AppModule {}
