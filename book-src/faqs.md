<h1 id="faqs" class="faq-title">FAQs</h1>

## So I get free protection from USD8 & sUSD8? {#so-i-get-free-insurance-from-usd8--susd8}

Yes, that's the benefit of USD8 compared to other stablecoins. You get Protection Score every block; the more and longer you hold USD8/sUSD8, the more score you get.

The rate of accumulating score differs, currently 1 USD8 gets you 1 score per day, while 1 sUSD8 gets you 0.1 score per day.


## Where does the payout come from? {#where-does-the-insurance-payout-come-from}

Payouts come from the [Cover Pools](./cover-pools.md), open token vaults that anyone can deposit into. Today there are two: [one holding wstETH and one holding USD8](https://usd8.fi/#cover-pools).

Depositors are rewarded with a high APY, funded by USD8's treasury yield. However, their deposits may be used to pay claims if a protected token drops more than 20% against its underlying, and each incident can use up to 50% of each Cover Pool's balance. High risk, high return.


## When can I use my protection score for a claim? {#when-can-i-use-my-insurance-score-for-a-claim}

Protection score becomes available 7 days after you earn it, and only available score can be used for a claim.
  
## I had USD8 before but not now, am I still protected? {#i-had-usd8-before-but-not-now-am-i-still-insured}

Yes. You should have some protection score accumulated; it does not expire. You can file claims as long as your score is 7 days old.

## How much payout do I get?

Depends on 1. your protection score vs others claiming at the same time 2. Cover Pool size limit.

The more Protection Score, the higher your claim weight. The max payout amount is 80%; you might get less than that if you have a low score - however you can always choose to not accept the final payout if it is too low and keep your Protection Score for future use.



## What's needed when filing a claim?

- the protected token you are claiming against
- protection score
- 10 USD8 bond, refunded after the claim if you were eligible
- boosters (optional)




## How do you reduce the Cover Pool LP risk?

Cover Pool assets might be deployed to cover claims, which makes it riskier; that's why it comes with a higher APY. To reduce Cover Pool risk, our team 
- independently vets every protocol before offering protection
- reviews third-party audits for each protocol
- adjusts/revokes coverage for each protocol based on ongoing monitoring

Claims are not expected to occur often, but there is always a possibility.



## What's different in beta?
Beta has a few safety training wheels which we plan to remove afterwards. During beta admin/Timelock has special rights and privileges.
- Admin can sign settlements in the unlikely event of a TEE failure. Admin or Timelock can dispute an incident payout settlement by submitting a new settlement root. This also adds a 3 day dispute window to the claim process, which will be removed after beta.
- Timelock can upgrade Registry, USD8, Treasury, and DefiInsurance; we plan to remove upgradability after beta.


## Does USD8 have a governance token?
Not at the moment.

## Show all the risks involved in USD8?
Sure, see [Transparency](./transparency.md)

## How does USD8 make money?
USD8 has several revenue models, 
- partial USD8 treasury yield
- 20% from payout left over - because claimers only get max 80% coverage, the leftover 20% is USD8's fees.
- partial loss recovered through [White Hat Economy](white-hat-economy.md)


## How can I contribute to USD8?

We welcome community contributions across mechanism design, partnerships, marketing, and more. To share proposals, critiques, or ideas, [open an issue in the usd8-core repository](https://github.com/Usd8-fi/usd8-core/issues) or join our [Telegram group](https://t.me/+e84i2oYk1ao1MTk1) to discuss them with the team. Contributors can earn [Boosters](defi-insurance.md#boosters).

  
  

## Who is behind USD8?

USD8 is built by [@codephobic](https://x.com/codephobic) - a Security Researcher with over 7 years of experience auditing top DeFi protocols and L2s. 
  

