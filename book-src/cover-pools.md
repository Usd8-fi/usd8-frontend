# Cover Pools

Cover Pools are public vaults anyone can deposit into and withdraw from at any time. Cover Pools

- accept a specific token as deposit, e.g. wstETH
- pay an APY in USD8 funded by USD8's treasury yield
- have a capped size

<div class="example-box">
  Warning - Cover Pool asset will be used to cover claims if any protected token suffers a price drop >= 20%.
</div>


## Protected Tokens {#insured-tokens}

Protected tokens are carefully evaluated, selected and adjusted on an ongoing basis. USD8 accepts independent security audits or certificates from the following sources.

- [OpenZeppelin](https://www.openzeppelin.com/) 
- [Trail of Bits](https://trailofbits.com/)
- [Consensys Diligence](https://diligence.security/)
- [SEAL Certification from Security Alliance](https://frameworks.securityalliance.dev/certs/overview/) 


## Withdraw

Withdrawal has a 7-day cooldown window and can be requested at any time when there are no active claims. 

If new claims are made during this time, the withdrawal process is then paused till the incident is resolved which can be another 9-12 days during beta (6-9 days after beta) from the first claim. During this time all assets in cool down are still exposed to the claim payouts. 

Assets in cool down do not gain yield and are still covering claims. Assets are withdrawable after cooldown at any time; they do not cover any claims nor gain yield anymore.


## Payout Limit {#insurance-payout-limit}

There is a limit for the total payout for each incident from the Cover Pool, currently set at 50%, meaning max payout of each incident is capped at 50% of the size of the current Cover Pool.