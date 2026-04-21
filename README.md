# Trading SSE Demo

这是一个基于 `Next.js + React + TypeScript + Express` 的 SSE Demo，目标不是演示“最简单怎么连上 EventSource”，而是演示一套更像真实交易前端项目的 SSE 封装方式。

这个项目适合用来学习这些问题：

- 前端怎么把 SSE 做成可维护的工程方案，而不是写在一个 `useEffect` 里
- 行情、K 线、订单、持仓、通知这些不同业务，怎么共用一套底层 SSE 能力
- 高频推送场景下，前端怎么做消息分发、批量消费、连接复用和自动重连
- 在 Next.js 项目里，怎么把“通信层”和“UI 层”拆开

<p align="center">
  <img src="./1.png" alt="Home" width="50%" />
</p>

## 这个项目是干什么的

这个项目是一个教学型 Demo，但代码风格尽量贴近真实交易项目。

页面里模拟了几个典型交易场景：

- `ticker`：行情价格推送
- `kline`：1 分钟 K 线更新
- `orderUpdate`：订单状态变化
- `positionUpdate`：持仓变化
- `notification`：系统通知或风险提醒

后端使用一个本地 Express SSE 服务来持续推送这些事件。前端不会直接在页面里 new `EventSource`，而是通过分层封装，把连接管理、消息分发和业务消费拆开。

## 为什么要做这个 Demo

很多 SSE 示例都只会写成这样：

1. 页面里 `useEffect`
2. `new EventSource(url)`
3. `onmessage -> setState`
4. 组件卸载时 `close()`

这种写法能跑，但只适合最小演示，不适合交易类前端。

因为交易系统的实时推送通常有这些特点：

- 消息频率高
- 频道多
- 不同模块都要消费实时数据
- 网络会抖动，连接会断
- 页面切换后不一定希望马上销毁连接
- 如果每条消息都直接触发 React 渲染，性能很容易出问题

所以这个 Demo 的核心目的，是把 SSE 从“能用”做成“能扩展、能复用、能讲清楚”。

## 项目怎么实现的

这个项目把 SSE 大致拆成 4 层。

### 1. 基础通信层

位置：

- `src/lib/sse/sse-client.ts`
- `src/lib/sse/reconnect-policy.ts`
- `src/lib/sse/client-registry.ts`

这一层只做连接相关的事情：

- 创建和关闭 `EventSource`
- 管理连接状态：`idle / connecting / open / error / closed`
- 处理心跳超时
- 自动重连
- 多页面/多模块之间共享连接

这一层不关心你收到的是行情还是订单，它只关心“连接本身”。

### 2. 消息分发层

位置：

- `src/lib/sse/message-dispatcher.ts`

这一层负责：

- 按 `event type` 分发消息
- 支持 parser
- 让不同业务注册不同 handler

比如 `ticker` 交给行情模块，`orderUpdate` 交给订单模块，互不影响。

### 3. 业务接入层

位置：

- `src/features/market`
- `src/features/order`
- `src/features/position`
- `src/features/notification`

这里每个业务模块都会有两部分：

- 一个 store：负责收消息、做批量合并、生成可消费状态
- 一个 hook：负责订阅对应事件，例如 `useMarketSSE`

也就是说，业务层只关心自己的数据，不重复写底层 SSE 逻辑。

### 4. UI 消费层

位置：

- `src/features/trading-terminal/trading-terminal.tsx`
- `app/page.tsx`

页面只拿业务 hook 的结果渲染 UI，比如：

- 行情卡片显示最新价格
- K 线表格显示最近 candle
- 订单面板显示 open orders
- 持仓面板显示当前仓位
- 通知面板显示最新消息

页面不直接处理连接细节，这样组件会干净很多。

## 为什么不要把所有逻辑都写在 useEffect 里

如果把这些逻辑都堆在页面里：

- 连接管理会和业务逻辑耦合在一起
- 一个页面能用，另一个页面又要复制一遍
- 不好测，不好维护
- 高频消息下容易反复 `setState`
- 重连、心跳、连接复用很难统一治理

所以更合理的方式是：

- 页面只负责展示
- hook 负责业务订阅
- store 负责状态聚合
- SSE client 负责连接管理

这就是这个 Demo 想表达的重点。

## 如何避免高频消息导致频繁重渲染

位置：

- `src/lib/sse/create-batched-store.ts`

这里做了一层简单但很实用的优化：

- 消息先进入队列
- 不马上更新 React 状态
- 在 `requestAnimationFrame` 时机统一 flush

这样可以把“一条消息一次渲染”，变成“一批消息一次渲染”。

在交易项目里，这种思路很常见。真实项目里还可以继续扩展成：

- 节流更新
- 时间片批处理
- 与 Zustand / Jotai / React Query 结合
- 分频道更新不同 store

## 目录结构

```text
app/
  layout.tsx
  page.tsx

server/
  src/
    app.ts
    lib/
      sse.ts
    routes/
      sse.route.ts

src/
  hooks/
    sse/
      use-shared-sse-client.ts
  lib/
    sse/
      client-registry.ts
      create-batched-store.ts
      message-dispatcher.ts
      reconnect-policy.ts
      sse-client.ts
      trading-sse-client.ts
  types/
    sse.ts
  features/
    market/
    order/
    position/
    notification/
    trading-terminal/
```

各目录职责：

- `server/src/routes/sse.route.ts`：模拟交易系统 SSE 推送
- `src/types/sse.ts`：统一定义事件类型和数据结构
- `src/lib/sse/`：SSE 基础设施层
- `src/hooks/sse/`：React 对 SSE client 的接入
- `src/features/*`：业务模块拆分
- `src/features/trading-terminal/`：交易终端风格页面示例

## 后端 SSE 推送了什么

后端提供的 SSE 地址默认是：

```bash
http://localhost:3001/api/stream
```

它会根据频道持续推送这些事件：

- `heartbeat`
- `ticker`
- `kline`
- `orderUpdate`
- `positionUpdate`
- `notification`

这些数据都是 mock 出来的，目的是帮助你观察前端 SSE 封装怎么工作，不是为了模拟完整交易撮合逻辑。

## 怎么启动

### 1. 安装依赖

```bash
npm install
```

### 2. 启动前端

```bash
npm run dev
```

默认会启动 Next.js 应用：

```bash
http://localhost:3000
```

### 3. 启动 SSE 服务

新开一个终端执行：

```bash
npm run server
```

默认会启动本地 SSE 服务：

```bash
http://localhost:3001
```

### 4. 打开页面

浏览器访问：

```bash
http://localhost:3000
```

这时你就能看到：

- 行情数字在更新
- K 线列表在更新
- 订单和持仓在变化
- 通知面板有新消息

## 推荐阅读顺序

如果你是新手，建议按这个顺序看代码：

1. `server/src/routes/sse.route.ts`
2. `src/types/sse.ts`
3. `src/lib/sse/sse-client.ts`
4. `src/lib/sse/message-dispatcher.ts`
5. `src/lib/sse/create-batched-store.ts`
6. `src/features/market/use-market-sse.ts`
7. `src/features/order/use-order-sse.ts`
8. `src/features/trading-terminal/trading-terminal.tsx`

这样比较容易先理解“消息从哪里来”，再理解“前端怎么接”，最后看“页面怎么用”。

## 这个 Demo 适合谁

适合这些场景：

- 正在学 SSE 的前端同学
- 想做交易前端、Web3 行情前端、实时看板的同学
- 面试前想复盘“实时通信怎么封装”的同学
- 想把 demo 代码升级成项目化结构的同学

## 你可以继续怎么扩展

如果你想把它继续往真实项目方向推，可以继续做这些事情：

- 支持鉴权，例如 token、cookie、签名参数
- 支持断线后按 `lastEventId` 或 `sequence` 做补偿拉取
- 加入多 tab 连接复用
- 用 Zustand/Jotai 接管各业务 store
- 增加 symbol 切换、频道订阅管理
- 把行情和账户流拆成不同连接
- 增加 reconnect 告警、埋点和监控

## 总结

这个项目本质上是一个 SSE 封装学习 Demo，但它不想停留在“最小可运行示例”。

它想演示的是：

- SSE 在前端应该怎么分层
- 交易类实时场景下应该关注哪些工程问题
- 如何把底层通信能力做成业务可复用的基础设施

如果你是拿它当学习笔记看，重点关注三件事：

- 连接管理怎么做
- 消息分发怎么做
- 业务层怎么只关心自己的数据

这样你后面不管接 WebSocket、SSE，还是别的实时推送方案，思路都会更清晰。
