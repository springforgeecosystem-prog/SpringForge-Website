import { Controller, Post, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import Stripe = require('stripe');
import { DatabaseService } from '../database/database.service';

@Controller('stripe')
export class StripeWebhookController {
  private readonly stripe: ReturnType<typeof Stripe>;

  constructor(private readonly db: DatabaseService) {
    this.stripe = new (Stripe as any)(process.env.STRIPE_SECRET_KEY ?? '');
  }

  @Post('webhook')
  async handleWebhook(@Req() req: Request, @Res() res: Response) {
    const sig = req.headers['stripe-signature'] as string;
    let event: { type: string; data: { object: any } };

    try {
      event = this.stripe.webhooks.constructEvent(
        (req as any).rawBody,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET ?? '',
      );
    } catch {
      return res.status(400).send('Bad webhook signature');
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const userId: string | null = session.client_reference_id;
      if (userId) {
        await this.db.query(
          `UPDATE subscriptions
           SET tier = 'ULTIMATE',
               stripe_customer_id = $1,
               stripe_price_id = $2,
               expires_at = NULL
           WHERE user_id = $3`,
          [session.customer, session.subscription, Number.parseInt(userId)],
        );
      }
    }

    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object;
      await this.db.query(
        `UPDATE subscriptions
         SET tier = 'COMMUNITY', expires_at = NULL
         WHERE stripe_customer_id = $1`,
        [subscription.customer],
      );
    }

    return res.json({ received: true });
  }
}
