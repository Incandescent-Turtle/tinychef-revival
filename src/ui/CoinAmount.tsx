import { formatNumber } from "../kernel/formatNumber";

/** A coin and a number. Screen readers can't see the coin, so they get a label instead. */
export function CoinAmount({ amount }: { amount: number }) {
  return (
    <span class="coin-amount" role="img" aria-label={`Coins: ${formatNumber(amount)}`}>
      <span class="coin" />
      {formatNumber(amount)}
    </span>
  );
}
