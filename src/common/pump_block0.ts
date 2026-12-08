import { PublicKey } from '@solana/web3.js';
/** Caller-maintained Global snapshot and intended execution slot; no hot-path RPC.
 * Also supply the curve creation slot and immutable exempt creator. Missing context
 * or a zero creation slot retains legacy zero-tax behavior, not proof of exemption.
 */
export class PumpBlock0Fee {
  constructor(public readonly block0TaxBps: bigint, public readonly currentSlot: bigint) {
    for (const n of [block0TaxBps, currentSlot]) if (typeof n !== "bigint" || n < 0n || n >= 1n << 64n) throw new RangeError('Expected u64');
  }
  static fromGlobalAccountData(data: Buffer, currentSlot: bigint): PumpBlock0Fee {
    if (data.length < 1096 || (data.length > 1096 && data.length < 1104) ||
        !data.subarray(0,8).equals(Buffer.from([167,232,232,177,200,108,114,127]))) throw new Error('Invalid Pump Global');
    return new PumpBlock0Fee(data.length === 1096 ? 0n : data.readBigUInt64LE(1096), currentSlot);
  }
  effectiveBps(createdAtSlot: bigint, taxExemptCreator: PublicKey, user: PublicKey): bigint {
    return createdAtSlot !== 0n && this.currentSlot <= createdAtSlot && !user.equals(taxExemptCreator) ? this.block0TaxBps : 0n;
  }
}
