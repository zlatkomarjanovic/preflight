export interface SubscriptionStatus {
  pro: boolean
  billingEnforced: boolean
  currentPeriodEnd: string | null
  customerId: string | null
}

export interface FramerBillingUser {
  framerUserId: string
  name: string
}
