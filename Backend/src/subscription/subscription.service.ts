import { Injectable } from '@nestjs/common';
import Stripe = require('stripe');
import { DatabaseService } from '../database/database.service';

@Injectable()
export class SubscriptionService {
  private readonly stripe: ReturnType<typeof Stripe>;

  constructor(private readonly db: DatabaseService) {
    this.stripe = new (Stripe as any)(process.env.STRIPE_SECRET_KEY ?? '');
  }

  async getStatus(userId: number) {
    // Upsert: create row if first time
    await this.db.query(
      `INSERT INTO subscriptions (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
      [userId],
    );

    // Reset usage if past reset date
    await this.db.query(
      `UPDATE subscriptions
       SET requests_used = 0,
           usage_reset_at = date_trunc('month', NOW()) + INTERVAL '1 month'
       WHERE user_id = $1 AND usage_reset_at < NOW()`,
      [userId],
    );

    const result = await this.db.query(
      `SELECT tier, requests_used, usage_reset_at, expires_at FROM subscriptions WHERE user_id = $1`,
      [userId],
    );
    const row = result.rows[0];

    return {
      tier: row.tier,
      requestsUsed: row.requests_used,
      requestsLimit: row.tier === 'ULTIMATE' ? null : 5,
      resetAt: row.usage_reset_at,
      expiresAt: row.expires_at ?? null,
    };
  }

  async incrementUsage(userId: number) {
    const sub = await this.db.query(
      `SELECT tier, requests_used FROM subscriptions WHERE user_id = $1`,
      [userId],
    );
    const row = sub.rows[0];
    if (!row || row.tier === 'ULTIMATE') {
      return { requestsUsed: row?.requests_used ?? 0, canMakeRequest: true };
    }

    const updated = await this.db.query(
      `UPDATE subscriptions SET requests_used = requests_used + 1
       WHERE user_id = $1 RETURNING requests_used`,
      [userId],
    );
    const requestsUsed = updated.rows[0].requests_used;
    return { requestsUsed, canMakeRequest: requestsUsed < 5 };
  }

  async cancelSubscription(userId: number) {
    const result = await this.db.query(
      `SELECT stripe_price_id, stripe_customer_id FROM subscriptions WHERE user_id = $1`,
      [userId],
    );
    const row = result.rows[0];

    if (!row?.stripe_price_id) {
      return { success: false, message: 'No active subscription found.' };
    }

    console.log('Cancelling subscription ID:', row.stripe_price_id);

    // Cancel at period end using stored subscription ID directly
    await this.stripe.subscriptions.update(row.stripe_price_id, {
      cancel_at_period_end: true,
    });

    const retrieved = await this.stripe.subscriptions.retrieve(row.stripe_price_id);
    const rawEnd = (retrieved as any).cancel_at;
    const periodEnd = rawEnd ? new Date(rawEnd * 1000) : null;

    await this.db.query(
      `UPDATE subscriptions SET expires_at = $1 WHERE user_id = $2`,
      [periodEnd, userId],
    );

    return {
      success: true,
      message: periodEnd
        ? `Subscription cancelled. You have access until ${periodEnd.toLocaleDateString()}.`
        : 'Subscription cancelled.',
    };
  }

  async createCheckoutSession(userId: number, email: string) {
    let sub = await this.db.query(
      `SELECT stripe_customer_id FROM subscriptions WHERE user_id = $1`,
      [userId],
    );
    let customerId: string = sub.rows[0]?.stripe_customer_id;

    if (customerId) {
      // Verify customer still exists and is not deleted in Stripe
      try {
        const existing = await this.stripe.customers.retrieve(customerId);
        if ((existing as any).deleted) {
          customerId = '';
        }
      } catch {
        customerId = '';
      }
      if (!customerId) {
        await this.db.query(
          `UPDATE subscriptions SET stripe_customer_id = NULL, stripe_price_id = NULL, tier = 'COMMUNITY' WHERE user_id = $1`,
          [userId],
        );
      }
    }

    if (!customerId) {
      const customer = await this.stripe.customers.create({ email });
      customerId = customer.id;
      await this.db.query(
        `UPDATE subscriptions SET stripe_customer_id = $1 WHERE user_id = $2`,
        [customerId, userId],
      );
    }

    const session = await this.stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
      client_reference_id: userId.toString(),
      success_url: process.env.STRIPE_SUCCESS_URL ?? 'http://localhost:3000/admin?payment=success',
      cancel_url: process.env.STRIPE_CANCEL_URL ?? 'http://localhost:3000/admin?payment=cancelled',
    });

    return { checkoutUrl: session.url };
  }
}
