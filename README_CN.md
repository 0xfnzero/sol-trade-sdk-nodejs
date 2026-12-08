<div align="center">
    <h1>🚀 Sol Trade SDK for Node.js</h1>
    <h3><em>全面的 TypeScript SDK，用于无缝 Solana DEX 交易</em></h3>
</div>

<p align="center">
    <strong>一个面向低延迟 Solana DEX 交易机器人的高性能 TypeScript SDK。该 SDK 以速度和效率为核心设计，支持与 PumpFun、Pump AMM（PumpSwap）、Bonk、Meteora DAMM v2、Raydium AMM v4 以及 Raydium CPMM 进行无缝、高吞吐量的交互，适用于对延迟高度敏感的交易策略。</strong>
</p>

<p align="center">
    <a href="https://www.npmjs.com/package/sol-trade-sdk">
        <img src="https://img.shields.io/npm/v/sol-trade-sdk.svg" alt="npm">
    </a>
    <a href="https://www.npmjs.com/package/sol-trade-sdk">
        <img src="https://img.shields.io/node/v/sol-trade-sdk.svg" alt="Node Version">
    </a>
    <a href="#许可证">
        <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License">
    </a>
</p>

<p align="center">
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
    <img src="https://img.shields.io/badge/Solana-9945FF?style=for-the-badge&logo=solana&logoColor=white" alt="Solana">
    <img src="https://img.shields.io/badge/DEX-4B8BBE?style=for-the-badge&logo=bitcoin&logoColor=white" alt="DEX Trading">
</p>

<p align="center">
    <a href="https://github.com/0xfnzero/sol-trade-sdk-nodejs/blob/main/README_CN.md">中文</a> |
    <a href="https://github.com/0xfnzero/sol-trade-sdk-nodejs/blob/main/README.md">English</a> |
    <a href="https://fnzero.dev/">Website</a> |
    <a href="https://t.me/fnzero_group">Telegram</a> |
    <a href="https://discord.gg/vuazbGkqQE">Discord</a>
</p>

当前版本：**12.0.1**。升级前请阅读 [迁移说明](RELEASE_NOTES.md)；历史变更见 [版本记录](CHANGELOG_CN.md)。

## 目录

Pump.fun 全局默认 V3，可按单笔交易切换 V1/V2/V3；[版本配置、多跳示例和模拟限制](docs/PUMPFUN_VERSIONS.md)。

官方单指令多跳（Pump.fun 内盘 / PumpSwap 外盘，均支持买卖）：[`pump_multi_hop`](examples/pump_multi_hop.ts)。运行方式与参数见[多跳说明](docs/PUMPFUN_VERSIONS.md#official-multi-hop)。

缓存交易入口支持 Auto / Official / Sequential：官方优先需要独立的最终下限和当前回购收款人；跨 DEX 保留逐跳。详见上方执行选择说明。

- [SDK 版本与相关项目](#sdk-版本与相关项目)
- [安装](#安装)
- [这个 SDK 适合什么场景](#这个-sdk-适合什么场景)
- [项目特性](#项目特性)
- [使用示例](#使用示例)
- [文档导航](#文档导航)
- [PumpSwap 缓存路由](#pumpswap-routes)

<a id="sdk-版本与相关项目"></a>

## 📦 SDK 版本与相关项目

各仓库版本独立，依赖兼容要求以对应 SDK 的安装说明为准。

| 语言 | 仓库 | 用途 | 版本 |
|----------|------------|-------------|---------|
| Rust | [sol-parser-sdk](https://github.com/0xfnzero/sol-parser-sdk) | DEX 交易与账户事件解析 | `v0.12.0` |
| Node.js | [sol-parser-sdk-nodejs](https://github.com/0xfnzero/sol-parser-sdk-nodejs) | DEX 交易与账户事件解析 | `v0.11.0` |
| Python | [sol-parser-sdk-python](https://github.com/0xfnzero/sol-parser-sdk-python) | DEX 交易与账户事件解析 | `v0.11.0` |
| Go | [sol-parser-sdk-golang](https://github.com/0xfnzero/sol-parser-sdk-golang) | DEX 交易与账户事件解析 | `v0.11.0` |
| Rust | [sol-trade-sdk](https://github.com/0xfnzero/sol-trade-sdk) | 交易构建、签名与多通道提交 | `v12.0.1` |
| Node.js | [sol-trade-sdk-nodejs](https://github.com/0xfnzero/sol-trade-sdk-nodejs) | 交易构建、签名与多通道提交 | `v12.0.1` |
| Python | [sol-trade-sdk-python](https://github.com/0xfnzero/sol-trade-sdk-python) | 交易构建、签名与多通道提交 | `v12.0.1` |
| Go | [sol-trade-sdk-golang](https://github.com/0xfnzero/sol-trade-sdk-golang) | 交易构建、签名与多通道提交 | `v12.0.1` |
| Rust | [sol-shred-sdk](https://github.com/0xfnzero/sol-shred-sdk) | 原始 Shred 解码与 ShredStream 指令事件 | `v7.0.0` |
| Rust | [solana-streamer](https://github.com/0xfnzero/solana-streamer) | gRPC / ShredStream 订阅与事件流封装 | `v7.0.0` |
| Rust | [sol-trade-router-sdk](https://github.com/0xfnzero/sol-trade-router-sdk) | 链上多跳 Router 与客户端 SDK | `v0.5.0` |

<a id="安装"></a>

## 安装

```sh
npm install sol-trade-sdk@12.0.1
```

运行仓库示例或参与开发时，再克隆源码：

```sh
git clone https://github.com/0xfnzero/sol-trade-sdk-nodejs
cd sol-trade-sdk-nodejs
npm install
npm run build
```

示例配置、离线回放与在线交易的区别见 [示例索引](examples/README.md)。

<a id="这个-sdk-适合什么场景"></a>

## 这个 SDK 适合什么场景

`sol-trade-sdk-nodejs` 将 FnZero Solana 交易 SDK 带到 TypeScript 和 Node.js 生态，适合 JavaScript/TypeScript 交易机器人、跟单服务、狙击机器人、后端自动化和 DEX 集成场景，在保持 Rust SDK 行为对齐的同时提供低延迟交易构建能力。

| 方向 | 覆盖范围 |
|------|----------|
| DEX 协议 | PumpFun、PumpSwap、Bonk、Meteora DAMM v2、Raydium AMM v4、Raydium CPMM |
| 交易流程 | `buySimple` / `sellSimple`、旧版 buy/sell 参数、跟单交易、狙击交易、地址查找表、durable nonce、中间件、共享基础设施 |
| 运行环境 | Node.js 18+、TypeScript、npm/yarn/pnpm 项目 |

<a id="项目特性"></a>

## ✨ 项目特性

1. **PumpFun 交易**: 统一 `buy`、`sell`、`buy_exact_quote_in` 流程，自动按 SOL 或 USDC quote 池选择旧版或 V2 链上指令
2. **PumpSwap 交易**: 支持 PumpSwap 池的交易操作
3. **Bonk 交易**: 支持 Bonk 的交易操作
4. **Raydium CPMM 交易**: 支持 Raydium CPMM (Constant Product Market Maker) 的交易操作
5. **Raydium AMM V4 交易**: 支持 Raydium AMM V4 (Automated Market Maker) 的交易操作
6. **Meteora DAMM V2 交易**: 支持 Meteora DAMM V2 (Dynamic AMM) 的交易操作
7. **多种 MEV 保护**: 支持 Rust v5.0.2 SWQoS 集合，包括 Jito、ZeroSlot、Temporal、Bloxroute、FlashBlock、BlockRazor、Astralane、Stellium、Lightspeed、Soyas、Speedlanding、Helius、Glaive 和默认 RPC
8. **并发交易**: 所有已配置的 SWQoS 通道和默认 RPC 通道都会发出提交；首个成功只影响返回，较慢通道会继续提交
9. **统一交易接口**: 使用统一的交易协议类型进行交易操作，并支持 Rust 对齐的 `buySimple` / `sellSimple` intent 参数
10. **中间件系统**: 支持自定义指令中间件，可在交易执行前对指令进行修改、添加或移除
11. **共享基础设施**: 多钱包可共享同一套 RPC 与 SWQoS 客户端，降低资源占用
12. **热路径 RPC 边界**: 交易执行使用调用方传入的 blockhash 或 durable nonce，不在热路径查询 blockhash、账户或余额

<a id="使用示例"></a>

## 🛠️ 使用示例

### 📋 交易流程

高层 intent API 可参考 [Simple Trading](examples/simple_trading.ts)，示例展示 `createSimpleBuyParams`、`BuyAmount.WithMaxInput`、`AccountPolicy.Auto` 以及到旧版 `TradeBuyParams` 的转换。

#### 1. 创建 TradingClient 实例

您可以参考 [示例：创建 TradingClient 实例](examples/trading_client.ts)。

**方法一：简单方式（单钱包）**
```typescript
import { TradingClient, TradeConfig, SwqosConfig, SwqosRegion } from 'sol-trade-sdk';

// 钱包
const payer = Keypair.fromSecretKey(/* 您的密钥 */);

// RPC URL
const rpcUrl = "https://mainnet.helius-rpc.com/?api-key=xxxxxx";

// 可配置多个 SWQoS 服务
const swqosConfigs: SwqosConfig[] = [
  { type: 'Default', rpcUrl },
  { type: 'Jito', uuid: "your_uuid", region: SwqosRegion.Frankfurt },
  { type: 'Bloxroute', apiToken: "your_api_token", region: SwqosRegion.Frankfurt },
  { type: 'Astralane', apiKey: "your_api_key", region: SwqosRegion.Frankfurt },
];

// 创建 TradeConfig 实例
const tradeConfig = new TradeConfig(rpcUrl, swqosConfigs);

// 创建 TradingClient
const client = new TradingClient(payer, tradeConfig);
```

**方法二：共享基础设施（多钱包）**

对于多钱包场景，创建一次基础设施并在钱包间共享。
参见 [示例：共享基础设施](examples/shared_infrastructure.ts)。

```typescript
import { TradingInfrastructure, InfrastructureConfig } from 'sol-trade-sdk';

// 创建一次基础设施（开销大）
const infraConfig = new InfrastructureConfig(rpcUrl, swqosConfigs);
const infrastructure = new TradingInfrastructure(infraConfig);

// 创建多个客户端共享同一基础设施（快速）
const client1 = TradingClient.fromInfrastructure(payer1, infrastructure);
const client2 = TradingClient.fromInfrastructure(payer2, infrastructure);
```

#### 2. 配置 Gas 费策略

```typescript
import { GasFeeStrategy } from 'sol-trade-sdk';

// 创建 GasFeeStrategy 实例
const gasFeeStrategy = new GasFeeStrategy();
// 设置全局策略
gasFeeStrategy.setGlobalFeeStrategy(150000, 150000, 500000, 500000, 0.001, 0.001);
```

#### 3. 构建交易参数

```typescript
import {
  AccountPolicy,
  BuyAmount,
  DexType,
  TradeTokenType,
  createSimpleBuyParams,
  simpleBuyParamsToTradeBuyParams,
  withSimpleBuyAccountPolicy,
  withSimpleBuySlippage,
} from 'sol-trade-sdk';

const simple = withSimpleBuyAccountPolicy(
  withSimpleBuySlippage(
    createSimpleBuyParams(
      DexType.PumpSwap,
      TradeTokenType.WSOL,
      mintPubkey,
      BuyAmount.WithMaxInput(buySolAmount),
      { type: 'PumpSwap', params: pumpSwapParams },
      recentBlockhash,
      gasFeeStrategy
    ),
    500
  ),
  AccountPolicy.Auto
);

const buyParams = simpleBuyParamsToTradeBuyParams(simple);
```

#### 4. 执行交易

```typescript
const result = await client.buy(buyParams);
console.log(`交易签名: ${result.signature}`);
```

### ⚡ 交易参数

关于所有交易参数（包括 `TradeBuyParams` 和 `TradeSellParams`）的详细信息，请参阅交易参数文档。

#### 关于 ShredStream

使用 shred 订阅事件时，由于 shred 的特性，您无法获取交易事件的完整信息。
在使用时，请确保您的交易逻辑所依赖的参数在 shred 中可用。

### 示例索引

完整示例、运行命令与配置要求见 [示例索引](examples/README.md)。

### ⚙️ SWQoS 服务配置说明

配置 SWQoS 服务时，请注意各服务的不同参数要求：

- **Jito**: 第一个参数是 UUID（如果没有 UUID，传空字符串 `""`）
- **其他 MEV 服务**: 第一个参数是 API Token

#### 自定义 URL 支持

每个 SWQoS 服务都支持可选的自定义 URL 参数：

```typescript
// 使用自定义 URL
const jitoConfig: SwqosConfig = {
  type: 'Jito',
  uuid: "your_uuid",
  region: SwqosRegion.Frankfurt,
  customUrl: "https://custom-jito-endpoint.com"
};

// 使用默认区域端点
const bloxrouteConfig: SwqosConfig = {
  type: 'Bloxroute',
  apiToken: "your_api_token",
  region: SwqosRegion.NewYork
};
```

**URL 优先级逻辑**:
- 如果提供了自定义 URL，将使用该 URL 而非区域端点
- 如果未提供自定义 URL，系统将使用指定区域的默认端点
- 这在保持向后兼容性的同时提供了最大的灵活性

使用多个 MEV 服务时，您需要使用 `Durable Nonce`。您需要使用 `fetchNonceInfo` 函数获取最新的 `nonce` 值，并在交易时将其作为 `durableNonce` 使用。

---

### 🔧 中间件系统说明

SDK 提供了强大的中间件系统，允许您在交易执行前修改、添加或移除指令。中间件按添加顺序执行：

```typescript
import { MiddlewareManager, ValidationMiddleware, TimerMiddleware } from 'sol-trade-sdk';

const manager = new MiddlewareManager()
  .addMiddleware(new FirstMiddleware())   // 最先执行
  .addMiddleware(new SecondMiddleware())  // 其次执行
  .addMiddleware(new ThirdMiddleware());  // 最后执行
```

### 🔍 地址查找表

地址查找表（ALT）允许您通过以紧凑的表格格式存储常用地址来优化交易大小并降低费用。

```typescript
import { fetchAddressLookupTableAccount, AddressLookupTableCache } from 'sol-trade-sdk';

// 从链上获取 ALT
const alt = await fetchAddressLookupTableAccount(rpc, altAddress);
console.log(`ALT 包含 ${alt.addresses.length} 个地址`);

// 使用缓存提高性能
const cache = new AddressLookupTableCache(rpc);
await cache.prefetch([altAddress1, altAddress2, altAddress3]);
const cached = cache.get(altAddress1);
```

### 🔍 Nonce 缓存

使用持久 Nonce 实现交易重放保护并优化交易处理。

```typescript
import { fetchNonceInfo, NonceCache } from 'sol-trade-sdk';

// 获取 nonce 信息
const nonceInfo = await fetchNonceInfo(rpc, nonceAccount);
```

<a id="cashback-支持pumpfun-pumpswap"></a>

## 💰 Cashback 支持（PumpFun / PumpSwap）

PumpFun 和 PumpSwap 为符合条件的代币支持 **cashback**：部分交易费用可以返还给用户。SDK **必须知道**代币是否启用了 cashback，以便买/卖指令包含正确的账户。

- **当参数来自 RPC 时**: 如果您使用 `PumpFunParams.fromMintByRpc` 或 `PumpSwapParams.fromPoolAddressByRpc`，SDK 会从链上读取 `isCashbackCoin`——无需额外步骤。
- **当参数来自已解码事件时**: 如果您从已解码的交易事件构建参数（例如外部解析服务输出），您**必须**将 cashback 标志传递给 SDK：
  - **PumpFun**: 从解析的事件构建参数时设置 `isCashbackCoin`。
  - **PumpSwap**: 手动构建参数时设置 `isCashbackCoin` 字段。

<a id="mev-保护服务"></a>

## 🛡️ MEV 保护服务

您可以通过官网申请密钥：[社区网站](https://fnzero.dev/swqos)

- **Jito**: 高性能区块空间
- **ZeroSlot**: 零延迟交易
- **Temporal**: 时间敏感交易
- **Bloxroute**: 区块链网络加速
- **FlashBlock**: 高速交易执行（API 密钥认证）
- **BlockRazor**: 高速交易执行（API 密钥认证）
- **Astralane**: 区块链网络加速

<a id="项目结构"></a>

## 📁 项目结构

```
src/
├── common/           # 通用功能和工具
├── constants/        # 常量定义
├── instruction/      # 指令构建
│   └── utils/        # 指令工具
├── swqos/            # MEV 服务客户端
├── trading/          # 统一交易引擎
│   ├── common/       # 交易通用工具
│   ├── core/         # 核心交易引擎
│   ├── middleware/   # 中间件系统
│   └── factory.ts    # 交易工厂
├── utils/            # 工具函数
│   ├── calc/         # 金额计算工具
│   └── price/        # 价格计算工具
└── index.ts          # 主库文件
```

<a id="重要注意事项"></a>

## ⚠️ 重要注意事项

1. 在主网使用前请充分测试
2. 正确配置私钥和 API Token
3. 注意滑点设置以避免交易失败
4. 监控余额和交易费用
5. 遵守相关法律法规

<a id="pumpswap-routes"></a>

## PumpSwap 自定义报价币与缓存路由

直接交易按实际输入／输出 mint 选择方向，支持池内自定义报价币。SOL 与非 SOL 报价池之间的交易需要明确的兑换路径；缺失的 creator、vault、Token Program 等账户应先由已验证的池快照补齐。

缓存路径分别计算买入与卖出，后续跳只使用前一跳的受保护输出，并校验报价时效和费用上下文。准备与离线签名不调用 RPC；缺少有效池状态或必要费用信息时拒绝构建。详见 [缓存接入指南](docs/USAGE.md#grpc-cache) 和 [历史失败修复与验证](docs/PUMPSWAP_REPORTED_FAILURE.md)。

运行 [缓存准备示例](examples/pumpswap_cached_prepare.ts) 可回放保存的池状态。离线程序执行与性能测试见 [示例索引](examples/README.md)，历史样本不代表实时价格或生产网络延迟。

<a id="api-兼容性"></a>

## API 兼容性

完整跨语言 API 对齐仍在进行；公开行为和支持边界见 [API 迁移说明](docs/USAGE.md#api-compatibility)，使用方法见 examples 目录。

### 可选的通道最低小费

每个 SWQOS 通道可选配置最低小费，单位为 SOL，支持 `0.0001` 等小数（内部按最接近的整数 lamports 比较）。每条买入/卖出费用策略的小费低于配置门槛时，在构建该通道的小费指令、签名和发送交易之前直接跳过；等于门槛时正常发送。不配置则不启用此新增过滤，保留原有行为；配置为 0 不会过滤非负小费。该设置独立于现有的 `check_min_tip` / `checkMinTip`，已有的全局检查行为不变。其他符合条件的通道（包括默认 RPC）仍正常参与。

```typescript
const provider: SwqosConfig = {
  type: SwqosType.Jito,
  apiKey: 'your_uuid',
  region: SwqosRegion.Frankfurt,
  minTipSol: 0.0001, // SOL; omit to preserve existing behavior
};
```

<a id="文档导航"></a>

## Pump block0 费用与收款地址

同步了 Pump/PumpSwap 2026-11-25 起使用的 8 个常规手续费收款地址；从历史事件传入的旧地址会映射到新地址。Mayhem 和 buyback 地址不变。Lunar Lander、Solami、Nextblock 的服务类型、客户端与配置入口已移除，已有配置请改用仍受支持的服务。

Pump 内盘 V1/V2/V3 的自动买卖报价支持 `PumpBlock0Fee`。使用最新 Global 的费率、预计执行 slot，以及完整曲线的创建 slot 和不可变免税创建者；不能用可编辑的 `creator` 代替。上下文缺省时保留 block0 为零的旧行为，显式输入预算和最小输出仍由调用者负责。**2026 年 12 月 6 日核验主网 Global 为 100 bps（1%）**，对应更新 slot 为 **477516894**。必须读取实时税率，不要硬编码此快照。事件或手动构造参数需同时补齐费用上下文、创建 slot 和不可变免税创建者；只设置税率而创建 slot 仍为零时，报价仍按免税处理。缺少上下文会高估输出，可能导致低滑点交易失败（6042）；免税资格按自己的 payer 判断，不是被跟单的钱包。PumpSwap 不收取此费用。

```typescript
import { PumpBlock0Fee } from 'sol-trade-sdk';
// globalAccountData, slot and params come from your subscription/cache.
params.block0Fee = PumpBlock0Fee.fromGlobalAccountData(globalAccountData, slot);
// params.bondingCurve must include createdAtSlot and taxExemptCreator.
```

从账户订阅更新上下文，不在解析/交易热路径上查询 RPC。为避免低估费用，尚未观察到创建 slot 之后的 slot 时保守计费；仅不可变创建者豁免。缓存报价使用缓存 Global 和调用者的 `CacheReadContext`；直接调用缓存报价时应传 payer。官方多跳遇到需纳税的内盘币时，该币必须位于收取费用的一跳，否则链上可能返回 6113；SDK 不猜测或重排路由。


## 文档导航

- [发布与迁移](RELEASE_NOTES.md)
- [使用指南](docs/USAGE.md)
- [示例索引](examples/README.md)
- [跨语言功能与边界](docs/cross-language-sync.md)


<a id="许可证"></a>

## 📄 许可证

MIT License

<a id="联系方式"></a>

## 💬 联系方式

- 官方网站: https://fnzero.dev/
- 项目仓库: https://github.com/0xfnzero/sol-trade-sdk-nodejs
- Telegram 群组: https://t.me/fnzero_group
- Discord: https://discord.gg/vuazbGkqQE


股票池同步：33 种官方股票/ETF、58 个股票池；配置扩展、USDC 起点、缓存选路与使用边界见 [11 SDK 同步说明](docs/STOCK_BRIDGE_SYNC.md)。
