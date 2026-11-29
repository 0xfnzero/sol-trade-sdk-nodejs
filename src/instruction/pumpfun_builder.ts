import { PumpBlock0Fee } from '../common/pump_block0';
import {pumpFunBuyExact,pumpFunSellExact} from "../calc/pumpfun_exact";
import {derivePumpV3Accounts} from "./pump_compact_accounts";
import {buildPumpBuyV3Instruction, buildPumpBuyExactQuoteInV3Instruction, buildPumpSellV3Instruction} from "./pump_upgrade";

export enum PumpFunVersion { Legacy = "v1", V2 = "v2", V3 = "v3" }
/**
 * PumpFun Protocol Instruction Builder
 *
 * Production-grade instruction builder for PumpFun bonding curve protocol.
 * Supports buy, sell, and cashback claim operations.
 * 100% port from Rust: src/instruction/pumpfun.rs
 */

import {
  PublicKey,
  Keypair,
  AccountMeta,
  TransactionInstruction,
  SystemProgram,
} from "@solana/web3.js";
import {
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID as SPL_ASSOCIATED_TOKEN_PROGRAM_ID,
  createCloseAccountInstruction,
  createSyncNativeInstruction,
  NATIVE_MINT,
} from "../common/spl-token";

const SOL_TOKEN_ACCOUNT = new PublicKey("So11111111111111111111111111111111111111111");

// ============================================
// Program IDs and Constants
// ============================================

/** PumpFun program ID */
export const PUMPFUN_PROGRAM_ID = new PublicKey(
  "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P"
);

/** Event Authority for PumpFun */
export const PUMPFUN_EVENT_AUTHORITY = new PublicKey(
  "Ce6TQqeHC9p8KetsN6JsjHK7UTZk7nasjjnr7XxXp9F1"
);

/** Fee Program */
export const PUMPFUN_FEE_PROGRAM = new PublicKey(
  "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ"
);

/** Global Volume Accumulator */
export const PUMPFUN_GLOBAL_VOLUME_ACCUMULATOR = new PublicKey(
  "Hq2wp8uJ9jCPsYgNHex8RtqdvMPfVGoYwjvF1ATiwn2Y"
);

/** Fee Config */
export const PUMPFUN_FEE_CONFIG = new PublicKey(
  "8Wf5TiAheLUqBrKXeYg2JtAFFMWtKdG2BSFgqUcPVwTt"
);

/** Global Account */
export const PUMPFUN_GLOBAL_ACCOUNT = new PublicKey(
  "4wTV1YmiEkRvAtNtsSGPtUrqRYQMe5SKy2uB4Jjaxnjf"
);

/** Fee Recipient */
export const PUMPFUN_FEE_RECIPIENT = new PublicKey(
  "2aSWZ3QXsNLVVBr1UB1HxSw7sqMRR2pv2qa5ohsTi5Gp"
);

/** Known normal fee recipients; the fallback for a bonding curve is the primary recipient. */
export const PUMPFUN_STANDARD_FEE_RECIPIENTS: PublicKey[] = [
  PUMPFUN_FEE_RECIPIENT,
  new PublicKey("DrcDxWxLi3i7Yd7cTyCyd44DE7pwS9BvFxSsPx1c7XTv"),
  new PublicKey("EAN7utdjyxhKVaqA69DRyxW5ffBhnidRZfifmfhwUgPm"),
  new PublicKey("Fso3Ggq2Um1pQT6Uzq8wDicgRh62vANYZUT8uqJd2fXh"),
  new PublicKey("BWNNnhN6id5j71h5wfkzmXjnV2fgF9zA61FqGJJjnakw"),
  new PublicKey("Eh7hTLi6iMbT55jAEYVgtN5QaSb6z9Ytzwxs2LGG5qg4"),
  new PublicKey("3Mqk6qHEj7r3TFNFYjCP85a5venbp2mefYQTSKVVchBC"),
  new PublicKey("A3cm36KqisUXVTSRCK6VQ7kvXLene4gsbQedhcd5MujQ"),
];

/**
 * Protocol extra fee recipients (Apr 2026 breaking upgrade).
 * One pubkey is appended after bonding-curve-v2 on buy/sell; account must be writable.
 * @see https://github.com/pump-fun/pump-public-docs/blob/main/docs/BREAKING_FEE_RECIPIENT.md
 */
export const PUMPFUN_PROTOCOL_EXTRA_FEE_RECIPIENTS: PublicKey[] = [
  new PublicKey("5YxQFdt3Tr9zJLvkFccqXVUwhdTWJQc1fFg2YPbxvxeD"),
  new PublicKey("9M4giFFMxmFGXtc3feFzRai56WbBqehoSeRE5GK7gf7"),
  new PublicKey("GXPFM2caqTtQYC2cJ5yJRi9VDkpsYZXzYdwYpGnLmtDL"),
  new PublicKey("3BpXnfJaUTiwXnJNe7Ej1rcbzqTTQUvLShZaWazebsVR"),
  new PublicKey("5cjcW9wExnJJiqgLjq7DEG75Pm6JBgE1hNv4B2vHXUW6"),
  new PublicKey("EHAAiTxcdDwQ3U4bU6YcMsQGaekdzLS3B5SmYo46kJtL"),
  new PublicKey("5eHhjP8JaYkz83CWwvGU2uMUXefd3AazWGx4gpcuEEYD"),
  new PublicKey("A7hAgCzFw14fejgCp387JUJRMNyz4j89JKnhtKU8piqW"),
];

/** V2 buyback fee recipients (same static pool as Rust `get_buyback_fee_recipient_random`). */
export const PUMPFUN_BUYBACK_FEE_RECIPIENTS: PublicKey[] = PUMPFUN_PROTOCOL_EXTRA_FEE_RECIPIENTS;

/** Mayhem Fee Recipients */
export const PUMPFUN_MAYHEM_FEE_RECIPIENTS: PublicKey[] = [
  new PublicKey("GesfTA3X2arioaHp8bbKdjG9vJtskViWACZoYvxp4twS"),
  new PublicKey("4budycTjhs9fD6xw62VBducVTNgMgJJ5BgtKq7mAZwn6"),
  new PublicKey("8SBKzEQU4nLSzcwF4a74F2iaUDQyTfjGndn6qUWBnrpR"),
  new PublicKey("4UQeTP1T39KZ9Sfxzo3WR5skgsaP6NZa87BAkuazLEKH"),
  new PublicKey("8sNeir4QsLsJdYpc9RZacohhK1Y5FLU3nC5LXgYB4aa6"),
  new PublicKey("Fh9HmeLNUMVCvejxCtCL2DbYaRyBFVJ5xrWkLnMH6fdk"),
  new PublicKey("463MEnMeGyJekNZFQSTUABBEbLnvMTALbT6ZmsxAbAdq"),
  new PublicKey("6AUH3WEHucYZyC61hqpqYUWVto5qA5hjHuNQ32GNnNxA"),
];

// ============================================
// Discriminators - from Rust src/instruction/utils/pumpfun.rs
// ============================================

/** Buy instruction discriminator */
export const PUMPFUN_BUY_DISCRIMINATOR: Buffer = Buffer.from([
  102, 6, 61, 18, 1, 218, 235, 234,
]);

/** Buy exact SOL in discriminator */
export const PUMPFUN_BUY_EXACT_SOL_IN_DISCRIMINATOR: Buffer = Buffer.from([
  56, 252, 116, 8, 158, 223, 205, 95,
]);

/** Sell instruction discriminator */
export const PUMPFUN_SELL_DISCRIMINATOR: Buffer = Buffer.from([
  51, 230, 133, 164, 1, 127, 131, 173,
]);

/** PumpFun V2 buy instruction discriminator */
export const PUMPFUN_BUY_V2_DISCRIMINATOR: Buffer = Buffer.from([
  184, 23, 238, 97, 103, 197, 211, 61,
]);

/** PumpFun V2 sell instruction discriminator */
export const PUMPFUN_SELL_V2_DISCRIMINATOR: Buffer = Buffer.from([
  93, 246, 130, 60, 231, 233, 64, 178,
]);

/** PumpFun V2 exact quote-in buy discriminator */
export const PUMPFUN_BUY_EXACT_QUOTE_IN_V2_DISCRIMINATOR: Buffer = Buffer.from([
  194, 171, 28, 70, 104, 77, 91, 47,
]);

/** Claim cashback discriminator */
export const PUMPFUN_CLAIM_CASHBACK_DISCRIMINATOR: Buffer = Buffer.from([
  37, 58, 35, 126, 190, 53, 228, 197,
]);

// ============================================
// Seeds
// ============================================

export const PUMPFUN_BONDING_CURVE_SEED = Buffer.from("bonding-curve");
export const PUMPFUN_BONDING_CURVE_V2_SEED = Buffer.from("bonding-curve-v2");
export const PUMPFUN_CREATOR_VAULT_SEED = Buffer.from("creator-vault");
export const PUMPFUN_USER_VOLUME_ACCUMULATOR_SEED = Buffer.from("user_volume_accumulator");
export const PUMPFUN_SHARING_CONFIG_SEED = Buffer.from("sharing-config");

// ============================================
// PDA Derivation Functions
// ============================================

/**
 * Derive the bonding curve PDA for a given mint
 */
export function getBondingCurvePda(mint: PublicKey): PublicKey {
  const [pda] = PublicKey.findProgramAddressSync(
    [PUMPFUN_BONDING_CURVE_SEED, mint.toBuffer()],
    PUMPFUN_PROGRAM_ID
  );
  return pda;
}

/**
 * Derive the bonding curve v2 PDA for a given mint
 */
export function getBondingCurveV2Pda(mint: PublicKey): PublicKey {
  const [pda] = PublicKey.findProgramAddressSync(
    [PUMPFUN_BONDING_CURVE_V2_SEED, mint.toBuffer()],
    PUMPFUN_PROGRAM_ID
  );
  return pda;
}

/**
 * Derive the creator vault PDA for a given creator
 */
export function getCreatorVaultPda(creator: PublicKey): PublicKey {
  const [pda] = PublicKey.findProgramAddressSync(
    [PUMPFUN_CREATOR_VAULT_SEED, creator.toBuffer()],
    PUMPFUN_PROGRAM_ID
  );
  return pda;
}

/**
 * Derive the user volume accumulator PDA for a given user
 */
export function getPumpFunUserVolumeAccumulatorPda(user: PublicKey): PublicKey {
  const [pda] = PublicKey.findProgramAddressSync(
    [PUMPFUN_USER_VOLUME_ACCUMULATOR_SEED, user.toBuffer()],
    PUMPFUN_PROGRAM_ID
  );
  return pda;
}

/**
 * Derive the fee sharing config PDA for a PumpFun mint.
 */
export function getPumpFunFeeSharingConfigPda(mint: PublicKey): PublicKey {
  const [pda] = PublicKey.findProgramAddressSync(
    [PUMPFUN_SHARING_CONFIG_SEED, mint.toBuffer()],
    PUMPFUN_FEE_PROGRAM
  );
  return pda;
}

/**
 * Get a random Mayhem fee recipient
 */
export function getRandomMayhemFeeRecipient(): PublicKey {
  const index = Math.floor(Math.random() * PUMPFUN_MAYHEM_FEE_RECIPIENTS.length);
  const recipient = PUMPFUN_MAYHEM_FEE_RECIPIENTS[index];
  if (!recipient) {
    return PUMPFUN_MAYHEM_FEE_RECIPIENTS[0]!;
  }
  return recipient;
}

export function getStandardFeeRecipientRandom(): PublicKey {
  return PUMPFUN_FEE_RECIPIENT;
}

/** Random protocol extra fee recipient (after bonding-curve-v2, mutable). */
export function getPumpFunProtocolExtraFeeRecipientRandom(): PublicKey {
  const index = Math.floor(Math.random() * PUMPFUN_PROTOCOL_EXTRA_FEE_RECIPIENTS.length);
  return PUMPFUN_PROTOCOL_EXTRA_FEE_RECIPIENTS[index] ?? PUMPFUN_PROTOCOL_EXTRA_FEE_RECIPIENTS[0]!;
}

/** Random PumpFun V2 buyback fee recipient. */
export function getPumpFunBuybackFeeRecipientRandom(): PublicKey {
  const index = Math.floor(Math.random() * PUMPFUN_BUYBACK_FEE_RECIPIENTS.length);
  return PUMPFUN_BUYBACK_FEE_RECIPIENTS[index] ?? PUMPFUN_BUYBACK_FEE_RECIPIENTS[0]!;
}

/** Reconcile contradictory parser flags using the pinned bonding-curve fee pools. */
export function reconcileMayhemModeForTrade(flag: boolean | undefined, recipient: PublicKey): boolean {
  if (flag !== undefined && typeof flag !== "boolean") throw new TypeError("Mayhem flag must be boolean");
  recipient = rotatePumpFeeRecipient(recipient);
  if (recipient.equals(PublicKey.default)) return flag ?? false;
  const mayhem = PUMPFUN_MAYHEM_FEE_RECIPIENTS.some(k => k.equals(recipient));
  if (flag === undefined) return mayhem;
  if (mayhem && !flag) return true;
  if (recipient.equals(PUMPFUN_FEE_RECIPIENT) && flag) return false;
  return flag;
}
export function feeRecipientOkForBondingCurveMode(recipient: PublicKey, mayhem: boolean): boolean {
  recipient = rotatePumpFeeRecipient(recipient);
  const reserved = PUMPFUN_MAYHEM_FEE_RECIPIENTS.some(k => k.equals(recipient));
  const normal = PUMPFUN_STANDARD_FEE_RECIPIENTS.some(k => k.equals(recipient));
  return mayhem ? reserved || (!normal && !recipient.equals(PublicKey.default)) : normal || (!reserved && !recipient.equals(PublicKey.default));
}

/**
 * Account #2 fee recipient: prefer gRPC/event `feeRecipient`; if `default` pubkey, random from mayhem or standard pool (Rust `pump_fun_fee_recipient_meta`).
 */
export function pumpFunFeeRecipientMeta(
  fromStream: PublicKey | undefined,
  isMayhemMode: boolean
): PublicKey {
  if (fromStream) fromStream = rotatePumpFeeRecipient(fromStream);
  if (fromStream && feeRecipientOkForBondingCurveMode(fromStream, isMayhemMode)) {
    return fromStream;
  }
  return isMayhemMode ? getRandomMayhemFeeRecipient() : getStandardFeeRecipientRandom();
}

// ============================================
// Types
// ============================================

export interface PumpFunBondingCurve {
  createdAtSlot?: bigint;
  taxExemptCreator?: PublicKey;
  complete?: boolean;
  account: PublicKey;
  virtualTokenReserves: bigint;
  virtualSolReserves: bigint;
  realTokenReserves: bigint;
  creator?: PublicKey;
  isMayhemMode: boolean;
  isCashbackCoin: boolean;
  quoteMint?: PublicKey;
}

export interface PumpFunParams {
  block0Fee?: PumpBlock0Fee;
  /** Explicit request version overrides TradeConfig. Low-level omission retains the legacy API. */
  version?: PumpFunVersion;
  quoteTokenProgram?: PublicKey;
  minimumOutputAmount?: bigint;
  /** Token-quoted V3 requires verified zero-fee mint snapshots. */
  baseTransferFeeBps?: number;
  quoteTransferFeeBps?: number;
  buybackRecipient?: PublicKey;
  bondingCurve: PumpFunBondingCurve;
  creatorVault: PublicKey;
  tokenProgram: PublicKey;
  associatedBondingCurve?: PublicKey;
  observedTradeCreator?: PublicKey;
  feeSharingCreatorVaultIfActive?: PublicKey;
  closeTokenAccountWhenSell?: boolean;
  /** From an already-decoded event (`tradeEvent.feeRecipient`); default pubkey -> random pool */
  feeRecipient?: PublicKey;
  /** Pool quote identity; SOL/WSOL sentinels describe native pools. User settlement mint selects legacy SOL versus V2 WSOL. */
  quoteMint?: PublicKey;
}

export interface PumpFunBuildBuyParams {
  payer: Keypair | PublicKey;
  inputMint?: PublicKey;
  outputMint: PublicKey;
  inputAmount: bigint;
  slippageBasisPoints?: bigint;
  fixedOutputAmount?: bigint;
  createOutputMintAta?: boolean;
  createInputMintAta?: boolean;
  closeInputMintAta?: boolean;
  protocolParams: PumpFunParams;
  useExactSolAmount?: boolean;
}

export interface PumpFunBuildSellParams {
  payer: Keypair | PublicKey;
  inputMint: PublicKey;
  outputMint?: PublicKey;
  inputAmount: bigint;
  slippageBasisPoints?: bigint;
  fixedOutputAmount?: bigint;
  createOutputMintAta?: boolean;
  closeInputMintAta?: boolean;
  protocolParams: PumpFunParams;
}

// ============================================
// Helper Functions
// ============================================

const MAX_SLIPPAGE_BPS = BigInt(9999);
const PUMPFUN_FEE_BASIS_POINTS = 95n;
const PUMPFUN_CREATOR_FEE_BASIS_POINTS = 30n;
const PHANTOM_DEFAULT_CREATOR_VAULT = new PublicKey(
  "2DR3iqRPVThyRLVJnwjPW1qiGWrp8RUFfHVjMbZyhdNc"
);

function calculateWithSlippageBuy(amount: bigint, basisPoints: bigint): bigint {
  const bps = basisPoints > MAX_SLIPPAGE_BPS ? MAX_SLIPPAGE_BPS : basisPoints;
  return amount + (amount * bps) / BigInt(10000);
}

function calculateWithSlippageSell(amount: bigint, basisPoints: bigint): bigint {
  const bps = basisPoints > MAX_SLIPPAGE_BPS ? MAX_SLIPPAGE_BPS : basisPoints;
  const result = amount - (amount * bps) / BigInt(10000);
  return result > BigInt(0) ? result : BigInt(1);
}

function isUsablePubkey(value: PublicKey | undefined): value is PublicKey {
  return (
    value !== undefined &&
    !value.equals(PublicKey.default) &&
    !value.equals(PHANTOM_DEFAULT_CREATOR_VAULT)
  );
}

function effectiveCreatorForTrade(protocolParams: PumpFunParams): PublicKey {
  if (isUsablePubkey(protocolParams.observedTradeCreator)) {
    return protocolParams.observedTradeCreator;
  }
  if (isUsablePubkey(protocolParams.bondingCurve.creator)) {
    return protocolParams.bondingCurve.creator;
  }
  return PublicKey.default;
}

function resolveCreatorVaultForIx(protocolParams: PumpFunParams, mint: PublicKey): PublicKey {
  if (isUsablePubkey(protocolParams.creatorVault)) {
    return protocolParams.creatorVault;
  }
  if (isUsablePubkey(protocolParams.feeSharingCreatorVaultIfActive)) {
    return protocolParams.feeSharingCreatorVaultIfActive;
  }
  const creator = effectiveCreatorForTrade(protocolParams);
  if (isUsablePubkey(creator)) {
    return getCreatorVaultPda(creator);
  }
  throw new Error(`creator_vault PDA derivation failed for mint ${mint.toBase58()}`);
}

function resolveCreatorVaultForSellV2(protocolParams: PumpFunParams, mint: PublicKey): PublicKey {
  if (isUsablePubkey(protocolParams.creatorVault)) {
    return protocolParams.creatorVault;
  }
  if (isUsablePubkey(protocolParams.feeSharingCreatorVaultIfActive)) {
    return protocolParams.feeSharingCreatorVaultIfActive;
  }
  const curveCreator = protocolParams.bondingCurve.creator;
  if (isUsablePubkey(curveCreator)) {
    return getCreatorVaultPda(curveCreator);
  }
  throw new Error(`creator_vault PDA derivation failed (curve_creator=${String(curveCreator)}, mint=${mint.toBase58()})`);
}

function effectivePumpMintTokenProgram(mint: PublicKey, protocolParams: PumpFunParams): PublicKey {
  if (mint.toBase58().endsWith("pump")) {
    return TOKEN_2022_PROGRAM_ID;
  }
  if (isUsablePubkey(protocolParams.tokenProgram)) {
    return protocolParams.tokenProgram;
  }
  return TOKEN_2022_PROGRAM_ID;
}

function effectiveQuoteMint(protocolParams: PumpFunParams): PublicKey {
  const quote = isUsablePubkey(protocolParams.quoteMint)
    ? protocolParams.quoteMint
    : protocolParams.bondingCurve.quoteMint;
  if (!isUsablePubkey(quote) || quote.equals(SOL_TOKEN_ACCOUNT)) return NATIVE_MINT;
  return quote;
}

function usesPumpFunV2Layout(protocolParams: PumpFunParams, settlementMint: PublicKey): boolean {
  return !isSolQuoteMint(effectiveQuoteMint(protocolParams)) || settlementMint.equals(NATIVE_MINT);
}

function isSolQuoteMint(mint: PublicKey): boolean {
  return mint.equals(SOL_TOKEN_ACCOUNT) || mint.equals(NATIVE_MINT);
}

function validateV2BuyQuoteMint(inputMint: PublicKey, quoteMint: PublicKey): void {
  if (isSolQuoteMint(quoteMint)) {
    if (inputMint.equals(SOL_TOKEN_ACCOUNT) || inputMint.equals(NATIVE_MINT)) return;
  } else if (inputMint.equals(quoteMint)) {
    return;
  }
  throw new Error(
    `PumpFun V2 buy input_mint ${inputMint.toBase58()} does not match quote_mint ${quoteMint.toBase58()}; USDC quote pools must be bought with USDC, not SOL`
  );
}

function validateV2SellQuoteMint(outputMint: PublicKey, quoteMint: PublicKey): void {
  if (isSolQuoteMint(quoteMint)) {
    if (outputMint.equals(SOL_TOKEN_ACCOUNT) || outputMint.equals(NATIVE_MINT)) return;
  } else if (outputMint.equals(quoteMint)) {
    return;
  }
  throw new Error(
    `PumpFun V2 sell output_mint ${outputMint.toBase58()} does not match quote_mint ${quoteMint.toBase58()}; USDC quote pools settle to USDC, not SOL`
  );
}

function associatedTokenAddress(mint: PublicKey, owner: PublicKey, tokenProgram: PublicKey): PublicKey {
  return getAssociatedTokenAddressSync(
    mint,
    owner,
    true,
    tokenProgram,
    SPL_ASSOCIATED_TOKEN_PROGRAM_ID
  );
}

function pushCreateOrWrapUserTokenAccount(
  instructions: TransactionInstruction[],
  payer: PublicKey,
  ata: PublicKey,
  mint: PublicKey,
  tokenProgram: PublicKey,
  amount: bigint
): void {
  instructions.push(
    createAssociatedTokenAccountIdempotentInstruction(
      payer,
      ata,
      payer,
      mint,
      tokenProgram,
      SPL_ASSOCIATED_TOKEN_PROGRAM_ID
    )
  );
  if (mint.equals(NATIVE_MINT)) {
    instructions.push(
      SystemProgram.transfer({
        fromPubkey: payer,
        toPubkey: ata,
        lamports: amount,
      })
    );
    instructions.push(createSyncNativeInstruction(ata));
  }
}

function getBuyTokenAmountFromSolAmount(
  amount: bigint,
  bondingCurve: PumpFunBondingCurve,
  creator: PublicKey,
  block0FeeBps = 0n
): bigint {
  return pumpFunBuyExact(bondingCurve.virtualTokenReserves,bondingCurve.virtualSolReserves,bondingCurve.realTokenReserves,amount,PUMPFUN_FEE_BASIS_POINTS+block0FeeBps+(isUsablePubkey(creator)?PUMPFUN_CREATOR_FEE_BASIS_POINTS:0n));
}

function getSellSolAmountFromTokenAmount(
  amount: bigint,
  bondingCurve: PumpFunBondingCurve,
  creator: PublicKey,
  block0FeeBps = 0n
): bigint {
  return pumpFunSellExact(bondingCurve.virtualTokenReserves,bondingCurve.virtualSolReserves,amount,PUMPFUN_FEE_BASIS_POINTS+block0FeeBps+(isUsablePubkey(creator)?PUMPFUN_CREATOR_FEE_BASIS_POINTS:0n));
}

// ============================================
// Instruction Builders
// ============================================

/**
 * Build buy instructions for PumpFun protocol
 * 100% port from Rust: src/instruction/pumpfun.rs build_buy_instructions
 */
export function buildPumpFunBuyInstructions(
  params: PumpFunBuildBuyParams
): TransactionInstruction[] {
  const version = params.protocolParams.version;
  if (version === PumpFunVersion.V3) return buildPumpFunV3Instructions(params, true);
  if (version === PumpFunVersion.V2) return buildPumpFunBuyV2Instructions(params);
  if (version !== undefined && version !== PumpFunVersion.Legacy) throw Error("Unknown PumpFun version");
  if (version === PumpFunVersion.Legacy) {
    if (!isSolQuoteMint(effectiveQuoteMint(params.protocolParams))) throw Error("PumpFun V1 requires a native SOL curve");
    if (params.inputMint && !params.inputMint.equals(PublicKey.default) && !params.inputMint.equals(SOL_TOKEN_ACCOUNT)) {
      throw Error("PumpFun V1 buys settle wallet SOL; use cached trade preparation for token settlement");
    }
  }
	const {
	  payer,
	  inputMint = SOL_TOKEN_ACCOUNT,
	  outputMint,
	  inputAmount,
	  slippageBasisPoints = BigInt(1000),
	  fixedOutputAmount,
	  createOutputMintAta = true,
	  createInputMintAta = false,
	  closeInputMintAta = false,
	  protocolParams,
	  useExactSolAmount = true,
	} = params;

	if (!inputMint.equals(PublicKey.default) && !usesPumpFunV2Layout(protocolParams,inputMint) && !isSolQuoteMint(inputMint)) throw Error("PumpFun native input_mint does not match quote_mint");
	if (usesPumpFunV2Layout(protocolParams, inputMint)) {
	  return buildPumpFunBuyV2Instructions({
	    ...params,
	    inputMint,
	    createInputMintAta,
	    closeInputMintAta,
	  });
	}

  if (inputAmount === BigInt(0)) {
    throw new Error("Amount cannot be zero");
  }

  const payerPubkey = payer instanceof Keypair ? payer.publicKey : payer;
  const instructions: TransactionInstruction[] = [];

  const { bondingCurve, creatorVault, associatedBondingCurve, feeRecipient } =
    protocolParams;
  const creator = effectiveCreatorForTrade(protocolParams);
  const creatorVaultAccount = (() => {
    try {
      return resolveCreatorVaultForIx(protocolParams, outputMint);
    } catch {
      return creatorVault;
    }
  })();

  // Derive bonding curve address
  const bondingCurveAddr =
    bondingCurve.account.equals(PublicKey.default) || !bondingCurve.account
      ? getBondingCurvePda(outputMint)
      : bondingCurve.account;

  // Get token program
  const tokenProgramId = effectivePumpMintTokenProgram(outputMint, protocolParams);

  // Derive associated bonding curve
  const associatedBondingCurveAddr =
    associatedBondingCurve && !associatedBondingCurve.equals(PublicKey.default)
      ? associatedBondingCurve
      : associatedTokenAddress(outputMint, bondingCurveAddr, tokenProgramId);

  // Derive user token account
  const userTokenAccount = associatedTokenAddress(outputMint, payerPubkey, tokenProgramId);

  // Derive user volume accumulator
  const userVolumeAccumulator = getPumpFunUserVolumeAccumulatorPda(payerPubkey);

  // Create ATA if needed
  if (createOutputMintAta) {
    instructions.push(
      createAssociatedTokenAccountIdempotentInstruction(
        payerPubkey,
        userTokenAccount,
        payerPubkey,
        outputMint,
        tokenProgramId,
        SPL_ASSOCIATED_TOKEN_PROGRAM_ID
      )
    );
  }

  const feeRecipientPk = pumpFunFeeRecipientMeta(feeRecipient, bondingCurve.isMayhemMode);

  // Derive bonding curve v2
  const bondingCurveV2 = getBondingCurveV2Pda(outputMint);

  // Track volume for cashback coins
  const trackVolume = bondingCurve.isCashbackCoin ? 1 : 0;

  const buyTokenAmount = fixedOutputAmount
    ? fixedOutputAmount
    : getBuyTokenAmountFromSolAmount(inputAmount, bondingCurve, creator, applicableBlock0Fee(protocolParams, payerPubkey));
  const maxSolCost = calculateWithSlippageBuy(inputAmount, slippageBasisPoints);

  // Build instruction data
  let data: Buffer;
  if (fixedOutputAmount !== undefined) {
    data = Buffer.alloc(25);
    PUMPFUN_BUY_DISCRIMINATOR.copy(data, 0);
    data.writeBigUInt64LE(fixedOutputAmount, 8);
    data.writeBigUInt64LE(inputAmount, 16);
    data[24] = trackVolume;
  } else if (useExactSolAmount) {
    // buy_exact_sol_in(spendable_sol_in: u64, min_tokens_out: u64, track_volume)
    const minTokensOut = calculateWithSlippageSell(buyTokenAmount, slippageBasisPoints);
    data = Buffer.alloc(25);
    PUMPFUN_BUY_EXACT_SOL_IN_DISCRIMINATOR.copy(data, 0);
    data.writeBigUInt64LE(inputAmount, 8);
    data.writeBigUInt64LE(minTokensOut, 16);
    data[24] = trackVolume;
  } else {
    // buy(token_amount: u64, max_sol_cost: u64, track_volume)
    data = Buffer.alloc(25);
    PUMPFUN_BUY_DISCRIMINATOR.copy(data, 0);
    data.writeBigUInt64LE(buyTokenAmount, 8);
    data.writeBigUInt64LE(maxSolCost, 16);
    data[24] = trackVolume;
  }

  // Build accounts
  const keys: AccountMeta[] = [
    { pubkey: PUMPFUN_GLOBAL_ACCOUNT, isSigner: false, isWritable: false },
    { pubkey: feeRecipientPk, isSigner: false, isWritable: true },
    { pubkey: outputMint, isSigner: false, isWritable: false },
    { pubkey: bondingCurveAddr, isSigner: false, isWritable: true },
    { pubkey: associatedBondingCurveAddr, isSigner: false, isWritable: true },
    { pubkey: userTokenAccount, isSigner: false, isWritable: true },
    { pubkey: payerPubkey, isSigner: true, isWritable: true },
    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    { pubkey: tokenProgramId, isSigner: false, isWritable: false },
    { pubkey: creatorVaultAccount, isSigner: false, isWritable: true },
    { pubkey: PUMPFUN_EVENT_AUTHORITY, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_GLOBAL_VOLUME_ACCUMULATOR, isSigner: false, isWritable: true },
    { pubkey: userVolumeAccumulator, isSigner: false, isWritable: true },
    { pubkey: PUMPFUN_FEE_CONFIG, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_FEE_PROGRAM, isSigner: false, isWritable: false },
    { pubkey: bondingCurveV2, isSigner: false, isWritable: false },
    { pubkey: getPumpFunProtocolExtraFeeRecipientRandom(), isSigner: false, isWritable: true },
  ];

  instructions.push(
    new TransactionInstruction({
      keys,
      programId: PUMPFUN_PROGRAM_ID,
      data,
    })
  );

  return instructions;
}

/**
 * Build sell instructions for PumpFun protocol
 * 100% port from Rust: src/instruction/pumpfun.rs build_sell_instructions
 */
export function buildPumpFunSellInstructions(
  params: PumpFunBuildSellParams
): TransactionInstruction[] {
  const version = params.protocolParams.version;
  if (version === PumpFunVersion.V3) return buildPumpFunV3Instructions(params, false);
  if (version === PumpFunVersion.V2) return buildPumpFunSellV2Instructions(params);
  if (version !== undefined && version !== PumpFunVersion.Legacy) throw Error("Unknown PumpFun version");
  if (version === PumpFunVersion.Legacy) {
    if (!isSolQuoteMint(effectiveQuoteMint(params.protocolParams))) throw Error("PumpFun V1 requires a native SOL curve");
    if (params.outputMint && !params.outputMint.equals(PublicKey.default) && !params.outputMint.equals(SOL_TOKEN_ACCOUNT)) {
      throw Error("PumpFun V1 sells settle wallet SOL; use cached trade preparation for token settlement");
    }
  }
  const {
    payer,
    inputMint,
    outputMint = SOL_TOKEN_ACCOUNT,
	  inputAmount,
	  slippageBasisPoints = BigInt(1000),
	  fixedOutputAmount,
	  createOutputMintAta = false,
	  closeInputMintAta = false,
	  protocolParams,
	} = params;

	if (!outputMint.equals(PublicKey.default) && !usesPumpFunV2Layout(protocolParams,outputMint) && !isSolQuoteMint(outputMint)) throw Error("PumpFun native output_mint does not match quote_mint");
	if (usesPumpFunV2Layout(protocolParams, outputMint)) {
	  return buildPumpFunSellV2Instructions({
	    ...params,
	    outputMint,
	    createOutputMintAta,
	  });
	}

  if (inputAmount === BigInt(0)) {
    throw new Error("Amount cannot be zero");
  }

  const payerPubkey = payer instanceof Keypair ? payer.publicKey : payer;
  const instructions: TransactionInstruction[] = [];

  const {
	  bondingCurve,
	  creatorVault,
	  associatedBondingCurve,
	  closeTokenAccountWhenSell,
	  feeRecipient,
	} = protocolParams;
  const creator = effectiveCreatorForTrade(protocolParams);
  const creatorVaultAccount = (() => {
    try {
      return resolveCreatorVaultForIx(protocolParams, inputMint);
    } catch {
      return creatorVault;
    }
  })();

  // Derive bonding curve address
  const bondingCurveAddr =
    bondingCurve.account.equals(PublicKey.default) || !bondingCurve.account
      ? getBondingCurvePda(inputMint)
      : bondingCurve.account;

  // Get token program
  const tokenProgramId = effectivePumpMintTokenProgram(inputMint, protocolParams);

  // Derive associated bonding curve
  const associatedBondingCurveAddr =
    associatedBondingCurve && !associatedBondingCurve.equals(PublicKey.default)
      ? associatedBondingCurve
      : associatedTokenAddress(inputMint, bondingCurveAddr, tokenProgramId);

  // Derive user token account
  const userTokenAccount = associatedTokenAddress(inputMint, payerPubkey, tokenProgramId);

  const feeRecipientPk = pumpFunFeeRecipientMeta(feeRecipient, bondingCurve.isMayhemMode);

  // Derive bonding curve v2
  const bondingCurveV2 = getBondingCurveV2Pda(inputMint);

  // Build instruction data (sell: token_amount, min_sol_output)
  const expectedSolOutput = getSellSolAmountFromTokenAmount(inputAmount, bondingCurve, creator, applicableBlock0Fee(protocolParams, payerPubkey));
  const minSolOutput = fixedOutputAmount
    ? fixedOutputAmount
    : calculateWithSlippageSell(expectedSolOutput, slippageBasisPoints);
  const data = Buffer.alloc(24);
  PUMPFUN_SELL_DISCRIMINATOR.copy(data, 0);
  data.writeBigUInt64LE(inputAmount, 8);
  data.writeBigUInt64LE(minSolOutput, 16);

  // Build accounts
  const keys: AccountMeta[] = [
    { pubkey: PUMPFUN_GLOBAL_ACCOUNT, isSigner: false, isWritable: false },
    { pubkey: feeRecipientPk, isSigner: false, isWritable: true },
    { pubkey: inputMint, isSigner: false, isWritable: false },
    { pubkey: bondingCurveAddr, isSigner: false, isWritable: true },
    { pubkey: associatedBondingCurveAddr, isSigner: false, isWritable: true },
    { pubkey: userTokenAccount, isSigner: false, isWritable: true },
    { pubkey: payerPubkey, isSigner: true, isWritable: true },
    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    { pubkey: creatorVaultAccount, isSigner: false, isWritable: true },
    { pubkey: tokenProgramId, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_EVENT_AUTHORITY, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_FEE_CONFIG, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_FEE_PROGRAM, isSigner: false, isWritable: false },
  ];

  // Add user volume accumulator for cashback coins
  if (bondingCurve.isCashbackCoin) {
    const userVolumeAccumulator = getPumpFunUserVolumeAccumulatorPda(payerPubkey);
    keys.push({ pubkey: userVolumeAccumulator, isSigner: false, isWritable: true });
  }

  // Add bonding curve v2
  keys.push({ pubkey: bondingCurveV2, isSigner: false, isWritable: false });
  keys.push({ pubkey: getPumpFunProtocolExtraFeeRecipientRandom(), isSigner: false, isWritable: true });

  instructions.push(
    new TransactionInstruction({
      keys,
      programId: PUMPFUN_PROGRAM_ID,
      data,
    })
  );

  // Close token account if requested
  if (closeInputMintAta || closeTokenAccountWhenSell) {
    instructions.push(
      createCloseAccountInstruction(
        userTokenAccount,
        payerPubkey,
        payerPubkey,
        [],
        tokenProgramId
      )
    );
  }

  return instructions;
}

/**
 * Build PumpFun V2 buy instructions (`buy_v2` / `buy_exact_quote_in_v2`).
 */
export function buildPumpFunBuyV2Instructions(
  params: PumpFunBuildBuyParams
): TransactionInstruction[] {
  const {
    payer,
    inputMint = SOL_TOKEN_ACCOUNT,
    outputMint,
    inputAmount,
    slippageBasisPoints = BigInt(1000),
    fixedOutputAmount,
    createOutputMintAta = true,
    createInputMintAta = false,
    closeInputMintAta = false,
    protocolParams,
    useExactSolAmount = true,
  } = params;

  if (inputAmount === 0n) {
    throw new Error("Amount cannot be zero");
  }

  const payerPubkey = payer instanceof Keypair ? payer.publicKey : payer;
  const instructions: TransactionInstruction[] = [];
  const bondingCurve = protocolParams.bondingCurve;
  const creator = effectiveCreatorForTrade(protocolParams);
  const creatorVaultAccount = resolveCreatorVaultForIx(protocolParams, outputMint);

  const bondingCurveAddr =
    bondingCurve.account.equals(PublicKey.default) || !bondingCurve.account
      ? getBondingCurvePda(outputMint)
      : bondingCurve.account;

  const baseTokenProgram = effectivePumpMintTokenProgram(outputMint, protocolParams);
  const quoteMint = effectiveQuoteMint(protocolParams);
  validateV2BuyQuoteMint(inputMint, quoteMint);
  const quoteTokenProgram = TOKEN_PROGRAM_ID;

  const associatedBaseBondingCurve = associatedTokenAddress(
    outputMint,
    bondingCurveAddr,
    baseTokenProgram
  );
  const associatedBaseUser = associatedTokenAddress(outputMint, payerPubkey, baseTokenProgram);

  const feeRecipientPk = pumpFunFeeRecipientMeta(
    protocolParams.feeRecipient,
    bondingCurve.isMayhemMode
  );
  const buybackFeeRecipient = getPumpFunBuybackFeeRecipientRandom();

  const associatedQuoteFeeRecipient = associatedTokenAddress(
    quoteMint,
    feeRecipientPk,
    quoteTokenProgram
  );
  const associatedQuoteBuybackFeeRecipient = associatedTokenAddress(
    quoteMint,
    buybackFeeRecipient,
    quoteTokenProgram
  );
  const associatedQuoteBondingCurve = associatedTokenAddress(
    quoteMint,
    bondingCurveAddr,
    quoteTokenProgram
  );
  const associatedQuoteUser = associatedTokenAddress(quoteMint, payerPubkey, quoteTokenProgram);
  const associatedCreatorVault = associatedTokenAddress(
    quoteMint,
    creatorVaultAccount,
    quoteTokenProgram
  );
  const sharingConfig = getPumpFunFeeSharingConfigPda(outputMint);
  const userVolumeAccumulator = getPumpFunUserVolumeAccumulatorPda(payerPubkey);
  const associatedUserVolumeAccumulator = associatedTokenAddress(
    quoteMint,
    userVolumeAccumulator,
    quoteTokenProgram
  );

  if (createOutputMintAta) {
    instructions.push(
      createAssociatedTokenAccountIdempotentInstruction(
        payerPubkey,
        associatedBaseUser,
        payerPubkey,
        outputMint,
        baseTokenProgram,
        SPL_ASSOCIATED_TOKEN_PROGRAM_ID
      )
    );
  }

  const buyTokenAmount = fixedOutputAmount
    ? fixedOutputAmount
    : getBuyTokenAmountFromSolAmount(inputAmount, bondingCurve, creator, applicableBlock0Fee(protocolParams, payerPubkey));
  const maxSolCost = calculateWithSlippageBuy(inputAmount, slippageBasisPoints);
  let data: Buffer;
  let quoteAmountToFund: bigint;
  if (fixedOutputAmount !== undefined) {
    data = Buffer.alloc(24);
    PUMPFUN_BUY_V2_DISCRIMINATOR.copy(data, 0);
    data.writeBigUInt64LE(fixedOutputAmount, 8);
    data.writeBigUInt64LE(inputAmount, 16);
    quoteAmountToFund = inputAmount;
  } else if (useExactSolAmount) {
    const minTokensOut = calculateWithSlippageSell(buyTokenAmount, slippageBasisPoints);
    data = Buffer.alloc(24);
    PUMPFUN_BUY_EXACT_QUOTE_IN_V2_DISCRIMINATOR.copy(data, 0);
    data.writeBigUInt64LE(inputAmount, 8);
    data.writeBigUInt64LE(minTokensOut, 16);
    quoteAmountToFund = inputAmount;
  } else {
    data = Buffer.alloc(24);
    PUMPFUN_BUY_V2_DISCRIMINATOR.copy(data, 0);
    data.writeBigUInt64LE(buyTokenAmount, 8);
    data.writeBigUInt64LE(maxSolCost, 16);
    quoteAmountToFund = maxSolCost;
  }

  if (createInputMintAta) {
    pushCreateOrWrapUserTokenAccount(
      instructions,
      payerPubkey,
      associatedQuoteUser,
      quoteMint,
      quoteTokenProgram,
      quoteAmountToFund
    );
  }

  const keys: AccountMeta[] = [
    { pubkey: PUMPFUN_GLOBAL_ACCOUNT, isSigner: false, isWritable: false },
    { pubkey: outputMint, isSigner: false, isWritable: false },
    { pubkey: quoteMint, isSigner: false, isWritable: false },
    { pubkey: baseTokenProgram, isSigner: false, isWritable: false },
    { pubkey: quoteTokenProgram, isSigner: false, isWritable: false },
    { pubkey: SPL_ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: feeRecipientPk, isSigner: false, isWritable: true },
    { pubkey: associatedQuoteFeeRecipient, isSigner: false, isWritable: true },
    { pubkey: buybackFeeRecipient, isSigner: false, isWritable: false },
    { pubkey: associatedQuoteBuybackFeeRecipient, isSigner: false, isWritable: true },
    { pubkey: bondingCurveAddr, isSigner: false, isWritable: true },
    { pubkey: associatedBaseBondingCurve, isSigner: false, isWritable: true },
    { pubkey: associatedQuoteBondingCurve, isSigner: false, isWritable: true },
    { pubkey: payerPubkey, isSigner: true, isWritable: true },
    { pubkey: associatedBaseUser, isSigner: false, isWritable: true },
    { pubkey: associatedQuoteUser, isSigner: false, isWritable: true },
    { pubkey: creatorVaultAccount, isSigner: false, isWritable: true },
    { pubkey: associatedCreatorVault, isSigner: false, isWritable: true },
    { pubkey: sharingConfig, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_GLOBAL_VOLUME_ACCUMULATOR, isSigner: false, isWritable: true },
    { pubkey: userVolumeAccumulator, isSigner: false, isWritable: true },
    { pubkey: associatedUserVolumeAccumulator, isSigner: false, isWritable: true },
    { pubkey: PUMPFUN_FEE_CONFIG, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_FEE_PROGRAM, isSigner: false, isWritable: false },
    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_EVENT_AUTHORITY, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];

  instructions.push(
    new TransactionInstruction({
      keys,
      programId: PUMPFUN_PROGRAM_ID,
      data,
    })
  );

  if (closeInputMintAta && quoteMint.equals(NATIVE_MINT)) {
    instructions.push(
      createCloseAccountInstruction(
        associatedQuoteUser,
        payerPubkey,
        payerPubkey,
        [],
        quoteTokenProgram
      )
    );
  }

  return instructions;
}

/**
 * Build PumpFun V2 sell instructions (`sell_v2`).
 */
export function buildPumpFunSellV2Instructions(
  params: PumpFunBuildSellParams
): TransactionInstruction[] {
  const {
    payer,
    inputMint,
    outputMint = SOL_TOKEN_ACCOUNT,
    inputAmount,
    slippageBasisPoints = BigInt(1000),
    fixedOutputAmount,
    createOutputMintAta = false,
    closeInputMintAta = false,
    protocolParams,
  } = params;

  if (inputAmount === 0n) {
    throw new Error("Amount cannot be zero");
  }

  const payerPubkey = payer instanceof Keypair ? payer.publicKey : payer;
  const instructions: TransactionInstruction[] = [];
  const bondingCurve = protocolParams.bondingCurve;
  const creator = effectiveCreatorForTrade(protocolParams);
  const creatorVaultAccount = resolveCreatorVaultForSellV2(protocolParams, inputMint);

  const bondingCurveAddr =
    bondingCurve.account.equals(PublicKey.default) || !bondingCurve.account
      ? getBondingCurvePda(inputMint)
      : bondingCurve.account;

  const baseTokenProgram = effectivePumpMintTokenProgram(inputMint, protocolParams);
  const quoteMint = effectiveQuoteMint(protocolParams);
  validateV2SellQuoteMint(outputMint, quoteMint);
  const quoteTokenProgram = TOKEN_PROGRAM_ID;

  const associatedBaseBondingCurve = associatedTokenAddress(
    inputMint,
    bondingCurveAddr,
    baseTokenProgram
  );
  const associatedBaseUser = associatedTokenAddress(inputMint, payerPubkey, baseTokenProgram);

  const feeRecipientPk = pumpFunFeeRecipientMeta(
    protocolParams.feeRecipient,
    bondingCurve.isMayhemMode
  );
  const buybackFeeRecipient = getPumpFunBuybackFeeRecipientRandom();

  const associatedQuoteFeeRecipient = associatedTokenAddress(
    quoteMint,
    feeRecipientPk,
    quoteTokenProgram
  );
  const associatedQuoteBuybackFeeRecipient = associatedTokenAddress(
    quoteMint,
    buybackFeeRecipient,
    quoteTokenProgram
  );
  const associatedQuoteBondingCurve = associatedTokenAddress(
    quoteMint,
    bondingCurveAddr,
    quoteTokenProgram
  );
  const associatedQuoteUser = associatedTokenAddress(quoteMint, payerPubkey, quoteTokenProgram);
  const associatedCreatorVault = associatedTokenAddress(
    quoteMint,
    creatorVaultAccount,
    quoteTokenProgram
  );
  const sharingConfig = getPumpFunFeeSharingConfigPda(inputMint);
  const userVolumeAccumulator = getPumpFunUserVolumeAccumulatorPda(payerPubkey);
  const associatedUserVolumeAccumulator = associatedTokenAddress(
    quoteMint,
    userVolumeAccumulator,
    quoteTokenProgram
  );

  if (createOutputMintAta) {
    instructions.push(
      createAssociatedTokenAccountIdempotentInstruction(
        payerPubkey,
        associatedQuoteUser,
        payerPubkey,
        quoteMint,
        quoteTokenProgram,
        SPL_ASSOCIATED_TOKEN_PROGRAM_ID
      )
    );
  }

  const expectedSolOutput = getSellSolAmountFromTokenAmount(inputAmount, bondingCurve, creator, applicableBlock0Fee(protocolParams, payerPubkey));
  const minSolOutput = fixedOutputAmount
    ? fixedOutputAmount
    : calculateWithSlippageSell(expectedSolOutput, slippageBasisPoints);
  const data = Buffer.alloc(24);
  PUMPFUN_SELL_V2_DISCRIMINATOR.copy(data, 0);
  data.writeBigUInt64LE(inputAmount, 8);
  data.writeBigUInt64LE(minSolOutput, 16);

  const keys: AccountMeta[] = [
    { pubkey: PUMPFUN_GLOBAL_ACCOUNT, isSigner: false, isWritable: false },
    { pubkey: inputMint, isSigner: false, isWritable: false },
    { pubkey: quoteMint, isSigner: false, isWritable: false },
    { pubkey: baseTokenProgram, isSigner: false, isWritable: false },
    { pubkey: quoteTokenProgram, isSigner: false, isWritable: false },
    { pubkey: SPL_ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: feeRecipientPk, isSigner: false, isWritable: true },
    { pubkey: associatedQuoteFeeRecipient, isSigner: false, isWritable: true },
    { pubkey: buybackFeeRecipient, isSigner: false, isWritable: false },
    { pubkey: associatedQuoteBuybackFeeRecipient, isSigner: false, isWritable: true },
    { pubkey: bondingCurveAddr, isSigner: false, isWritable: true },
    { pubkey: associatedBaseBondingCurve, isSigner: false, isWritable: true },
    { pubkey: associatedQuoteBondingCurve, isSigner: false, isWritable: true },
    { pubkey: payerPubkey, isSigner: true, isWritable: true },
    { pubkey: associatedBaseUser, isSigner: false, isWritable: true },
    { pubkey: associatedQuoteUser, isSigner: false, isWritable: true },
    { pubkey: creatorVaultAccount, isSigner: false, isWritable: true },
    { pubkey: associatedCreatorVault, isSigner: false, isWritable: true },
    { pubkey: sharingConfig, isSigner: false, isWritable: false },
    { pubkey: userVolumeAccumulator, isSigner: false, isWritable: true },
    { pubkey: associatedUserVolumeAccumulator, isSigner: false, isWritable: true },
    { pubkey: PUMPFUN_FEE_CONFIG, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_FEE_PROGRAM, isSigner: false, isWritable: false },
    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_EVENT_AUTHORITY, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];

  instructions.push(
    new TransactionInstruction({
      keys,
      programId: PUMPFUN_PROGRAM_ID,
      data,
    })
  );

  if (closeInputMintAta || protocolParams.closeTokenAccountWhenSell) {
    instructions.push(
      createCloseAccountInstruction(
        associatedBaseUser,
        payerPubkey,
        payerPubkey,
        [],
        baseTokenProgram
      )
    );
  }

  return instructions;
}

/** Build from caller-owned state only. Native V3 settles wallet SOL, never a WSOL balance. */
export function buildPumpFunV3Instructions(params: PumpFunBuildBuyParams | PumpFunBuildSellParams, buy: boolean): TransactionInstruction[] {
  const p = params.protocolParams, curve = p.bondingCurve;
  const payer = params.payer instanceof Keypair ? params.payer.publicKey : params.payer;
  const mint = (buy ? (params as PumpFunBuildBuyParams).outputMint : (params as PumpFunBuildSellParams).inputMint);
  const quoteMint = effectiveQuoteMint(p), native = isSolQuoteMint(quoteMint);
  const settlement = buy ? (params as PumpFunBuildBuyParams).inputMint : (params as PumpFunBuildSellParams).outputMint;
  if (settlement && !settlement.equals(native ? SOL_TOKEN_ACCOUNT : quoteMint)) throw Error("PumpFun V3 quote endpoint mismatch; native curves settle wallet SOL, not WSOL tokens");
  if (!getBondingCurvePda(mint).equals(curve.account) || curve.complete || curve.isCashbackCoin) throw Error("PumpFun V3 requires a matching active non-cashback curve");
  const tokenProgram = p.tokenProgram;
  const quoteTokenProgram = native ? TOKEN_PROGRAM_ID : p.quoteTokenProgram;
  if (!quoteTokenProgram || ![TOKEN_PROGRAM_ID,TOKEN_2022_PROGRAM_ID].some(k=>k.equals(tokenProgram))
      || ![TOKEN_PROGRAM_ID,TOKEN_2022_PROGRAM_ID].some(k=>k.equals(quoteTokenProgram))) throw Error("PumpFun V3 requires actual mint token programs");
  if (!native && (p.baseTransferFeeBps !== 0 || p.quoteTransferFeeBps !== 0 || p.minimumOutputAmount === undefined)) throw Error("Token-quoted V3 requires explicit minimum output and verified zero transfer fees");
  if ((p.baseTransferFeeBps ?? 0) !== 0 || (p.quoteTransferFeeBps ?? 0) !== 0) throw Error("PumpFun V3 transfer-fee mints are unsupported");
  let amount = params.inputAmount;
  const slippage = params.slippageBasisPoints ?? 1000n;
  if (amount <= 0n || amount >= 1n<<64n || slippage < 0n || slippage > 9999n) throw Error("Invalid PumpFun amount or slippage");
  const creator = effectiveCreatorForTrade(p);
  let fixedOutput = params.fixedOutputAmount;
  if (buy && (params as PumpFunBuildBuyParams).useExactSolAmount === false && fixedOutput === undefined) {
    if (!native) throw Error("Token-quoted V3 maximum-input buys require an explicit fixed output");
    fixedOutput = getBuyTokenAmountFromSolAmount(amount, curve, creator, applicableBlock0Fee(p, payer));
    if (fixedOutput >= curve.realTokenReserves) throw Error("Graduating V3 buy requires an explicit output limit");
    amount = calculateWithSlippageBuy(amount, slippage);
    if (amount >= 1n << 64n) throw Error("PumpFun V3 maximum input exceeds u64");
  }
  const exactOut = buy && fixedOutput !== undefined;
  let minimum = fixedOutput ?? p.minimumOutputAmount;
  if (minimum === undefined) {
    const estimated = buy ? getBuyTokenAmountFromSolAmount(amount, curve, creator, applicableBlock0Fee(p, payer))
      : getSellSolAmountFromTokenAmount(amount, curve, creator, applicableBlock0Fee(p, payer));
    if (buy && estimated >= curve.realTokenReserves) throw Error("Graduating V3 buy requires an explicit minimum output");
    minimum = calculateWithSlippageSell(estimated, slippage);
  }
  if (minimum <= 0n || minimum >= 1n<<64n) throw Error("PumpFun V3 requires a nonzero u64 minimum");
  const accounts = derivePumpV3Accounts({user:payer,baseMint:mint,quoteMint,baseTokenProgram:tokenProgram,quoteTokenProgram,
    buybackRecipient:p.buybackRecipient ?? getPumpFunBuybackFeeRecipientRandom(),cashback:curve.isCashbackCoin,complete:curve.complete});
  const instructions: TransactionInstruction[] = [];
  const createAta = (m:PublicKey, program:PublicKey) => instructions.push(createAssociatedTokenAccountIdempotentInstruction(payer,getAssociatedTokenAddressSync(m,payer,true,program),payer,m,program));
  if (buy && (params as PumpFunBuildBuyParams).createOutputMintAta !== false) createAta(mint,tokenProgram);
  if (!native && (buy ? (params as PumpFunBuildBuyParams).createInputMintAta : (params as PumpFunBuildSellParams).createOutputMintAta)) createAta(quoteMint,quoteTokenProgram);
  instructions.push(exactOut ? buildPumpBuyV3Instruction(accounts,minimum,amount,false)
    : buy ? buildPumpBuyExactQuoteInV3Instruction(accounts,amount,minimum,false) : buildPumpSellV3Instruction(accounts,amount,minimum));
  if (!buy && (params.closeInputMintAta || p.closeTokenAccountWhenSell)) instructions.push(createCloseAccountInstruction(getAssociatedTokenAddressSync(mint,payer,true,tokenProgram),payer,payer,[],tokenProgram));
  return instructions;
}

export function buildPumpFunClaimCashbackInstruction(payer: PublicKey): TransactionInstruction {
  const userVolumeAccumulator = getPumpFunUserVolumeAccumulatorPda(payer);

  const keys: AccountMeta[] = [
    { pubkey: payer, isSigner: true, isWritable: true },
    { pubkey: userVolumeAccumulator, isSigner: false, isWritable: true },
    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_EVENT_AUTHORITY, isSigner: false, isWritable: false },
    { pubkey: PUMPFUN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];

  return new TransactionInstruction({
    keys,
    programId: PUMPFUN_PROGRAM_ID,
    data: PUMPFUN_CLAIM_CASHBACK_DISCRIMINATOR,
  });
}

// ===== Async Fetch Functions - from Rust: src/instruction/utils/pumpfun.rs =====

/**
 * Fetch bonding curve account from RPC.
 * 100% from Rust: src/instruction/utils/pumpfun.rs fetch_bonding_curve_account
 */
export async function fetchBondingCurveAccount(
  connection: { getAccountInfo: (pubkey: PublicKey) => Promise<{ value?: { data: Buffer } }> },
  mint: PublicKey
): Promise<{ bondingCurve: PumpFunBondingCurve; bondingCurvePda: PublicKey } | null> {
  const bondingCurvePda = getBondingCurvePda(mint);
  const account = await connection.getAccountInfo(bondingCurvePda);
  
  if (!account?.value?.data || account.value.data.length === 0) {
    return null;
  }
  
  const { decodePumpFunBondingCurveData } = await import('../params');
  const curve = decodePumpFunBondingCurveData(account.value.data, bondingCurvePda);
  return { bondingCurve: curve, bondingCurvePda };
}

/**
 * Get creator from creator vault PDA.
 * 100% from Rust: src/instruction/utils/pumpfun.rs get_creator
 */
export function getCreator(creatorVaultPda: PublicKey): PublicKey {
  // Check if creator_vault_pda is default
  const defaultBytes = Buffer.alloc(32);
  if (creatorVaultPda.equals(new PublicKey(defaultBytes))) {
    return new PublicKey(defaultBytes);
  }
  
  // Check against default creator vault
  const defaultCreatorVault = getCreatorVaultPda(new PublicKey(defaultBytes));
  if (creatorVaultPda.equals(defaultCreatorVault)) {
    return new PublicKey(defaultBytes);
  }
  
  return creatorVaultPda;
}

/**
 * Get buy price (tokens received for SOL).
 * 100% from Rust: src/instruction/utils/pumpfun.rs get_buy_price
 */
export function getBuyPrice(
  amount: bigint,
  virtualSolReserves: bigint,
  virtualTokenReserves: bigint,
  realTokenReserves: bigint
): bigint {
  if (amount === 0n) {
    return 0n;
  }
  
  const n = virtualSolReserves * virtualTokenReserves;
  const i = virtualSolReserves + amount;
  const r = n / i + 1n;
  const s = virtualTokenReserves - r;
  
  return s < realTokenReserves ? s : realTokenReserves;
}

function applicableBlock0Fee(p: PumpFunParams, user: PublicKey): bigint {
  return p.block0Fee?.effectiveBps(p.bondingCurve.createdAtSlot ?? 0n,
    p.bondingCurve.taxExemptCreator ?? PublicKey.default, user) ?? 0n;
}

const RETIRED_FEE_RECIPIENTS = [new PublicKey("62qc2CNXwrYqQScmEdiZFFAnJR262PxWEuNQtxfafNgV"),new PublicKey("7VtfL8fvgNfhz17qKRMjzQEXgbdpnHHHQRh54R9jP2RJ"),new PublicKey("7hTckgnGnLQR6sdH7YkqFTAA7VwTfYFaZ6EhEsU3saCX"),new PublicKey("9rPYyANsfQZw3DnDmKE3YCQF5E8oD89UXoHn9JFEhJUz"),new PublicKey("AVmoTthdrX6tKt4nDjco2D775W2YK3sDhxPcMmzUAmTY"),new PublicKey("CebN5WGQ4jvEPvsVU4EoHEpgzq1VV7AbicfhtW4xC9iM"),new PublicKey("FWsW1xNtWscwNmKv6wVsU1iTzRN6wmmk3MjxRP5tT7hz"),new PublicKey("G5UZAVbAf46s7cKWoyKu8kYTip9DGTpbLZ2qa9Aq69dP")];
export function rotatePumpFeeRecipient(key: PublicKey): PublicKey {
 const index = RETIRED_FEE_RECIPIENTS.findIndex(k => k.equals(key));
 return index < 0 ? key : PUMPFUN_STANDARD_FEE_RECIPIENTS[index]!;
}
