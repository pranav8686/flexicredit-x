# FlexiCredit X — Financial Methodology

> **Simulation Disclosure:** This assessment uses synthetic financial information and illustrative assumptions. It is not an actual loan approval, creditworthiness determination, credit score, or lender offer.

## 1. Monetary & Temporal Conventions
- **Currency Unit:** Integer **paise** (`100 paise = ₹1`). Rates stored in basis points (`100 bps = 1.00%`) or explicit decimal annual percentage rates.
- **Calendar Dates:** Explicit `YYYY-MM-DD` strings in `Asia/Kolkata` display context.
- **Zero-Period Inclusion:** Missing days within an active observation window where no payout occurred are recorded as `0` income when evaluating daily/weekly averages and volatility (distinguished from `insufficient_history` when observation span `< 30 days`).

## 2. Income Volatility & Concentration
- **Mean Income ($\mu$):** Arithmetic mean across period buckets (including zero-earning periods).
- **Standard Deviation ($\sigma$):** Population/sample standard deviation across period buckets.
- **Coefficient of Variation (CV):** $\text{CV} = \frac{\sigma}{\mu} \times 100$ (guarded when $\mu \le 0$).
- **Downside Deviation:** Semi-deviation computed strictly below the median income.
- **MAD (Median Absolute Deviation):** $\text{median}(|x_i - \text{median}(x)|)$.
- **Income Concentration (HHI):** $\text{HHI} = \sum_{k} s_k^2$ where $s_k$ is source $k$'s share of total usable income (`0` to `1`, higher = more concentrated on a single platform/source).
- **Demonstration Volatility Classifications (Policy `v1.0.0`):**
  - `insufficient_information`: Observation span `< 30 days` or `< 4` income events.
  - `stable`: $\text{CV} < 20\%$
  - `mildly_irregular`: $20\% \le \text{CV} < 40\%$
  - `moderately_volatile`: $40\% \le \text{CV} < 65\%$
  - `highly_volatile`: $\text{CV} \ge 65\%$

## 3. Credit Affordability Engine
1. **Usable Income:** Gross payouts excluding internal transfers, reimbursements, and direct business/fuel operating costs (preventing revenue-vs-income inflation).
2. **Conservative Monthly Income ($I_c$):**
   $$I_c = \max\left(0, \min\left(P_{25,\text{monthly}}, \; \mu_{\text{monthly}} - 0.5\,\sigma_{\text{monthly}}\right)\right)$$
   If insufficient history, falls back to explicit conservative heuristic flagged as low-confidence.
3. **Available Conservative Surplus ($S_c$):**
   $$S_c = I_c - E_{\text{essential}} - C_{\text{business}} - O_{\text{existing}} - R_{\text{savings}}$$
4. **Initial Repayment Ceiling ($C_0$):**
   $$C_0 = \max(0, \; S_c \times f_{\text{safety}})$$
   where $f_{\text{safety}}$ scales conservatively with volatility tier (`0.75` stable, `0.65` mildly irregular, `0.55` moderately volatile, `0.45` highly volatile).
5. **Mandatory Timeline Liquidity Verification:**
   An installment is feasible **only** if running a daily cash-flow replay across the evaluation horizon (respecting actual payout dates, essential expenses, existing obligations, and minimum cash buffer) never breaches the hard shortfall threshold under expected cash timing.
6. **Amortization Math:**
   Standard level-payment formula handling $r = 0$ (`P = PMT * n`) and $r > 0$ (`P = PMT * (1 - (1+r)^-n) / r`), using integer paise rounding on the final installment so total principal + interest clears to zero.

## 4. Three-Scenario Stress & Baseline Comparison
- **Optimistic / Expected / Adverse:** Parameterized multipliers for earnings, payout delay days, missed working days, essential expense inflation, and optional emergency shocks.
- **Event Ordering Convention:** Configurable `payout_before_repayment` (default) vs `repayment_before_payout` for sensitivity testing when payouts and installments land on the same calendar date.
- **Traditional Baseline:** Uses historical mean monthly income $\times$ fixed illustrative installment-to-income ratio (e.g., `35%`) assuming smooth monthly income, evaluated on the exact same synthetic transaction timeline so shortfalls are measured apples-to-apples.

## 5. Monte Carlo (`Flexi Probability Lab`)
- Seeded **Mulberry32** PRNG + **Circular Block Bootstrap** (default block size 7 days) preserving weekday/weekend earning clusters and consecutive dry spells, combined with configurable payout delay probabilities and expense shock Bernoulli draws.
- **Limitation:** Simulated shortfall frequency measures cash-flow stress under the modeled historical block distribution; it is **not** an empirically calibrated probability of real-world loan default.

## 6. Fairness Invariance
- Worker category (`delivery_partner`, `driver`, `freelancer`, etc.) is **never** an input to affordability, safety factors, or stress classification.
- Counterfactual invariance tests prove that changing only the worker category label yields `0` paise difference in simulated sustainable installment.
