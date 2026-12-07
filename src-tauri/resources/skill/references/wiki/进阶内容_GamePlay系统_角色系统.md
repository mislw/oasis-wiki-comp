# 进阶内容/GamePlay系统/角色系统

> 官方知识库同步分类，共 11 篇文章

---

## 修改主角属性

> 文档路径: 进阶内容 > GamePlay系统 > 角色系统 > 修改主角属性

> 文档ID: 153 | [官网原文](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=pEl94JLX)

> 更新: 2025-06-19 11:33:39

**涉及API/标识符:** `UGCPawnAttrSystem.SetSpeedScale`

#  修改主角属性

在游戏制作过程中，我们可以在 和平精英的角色 的基础上进行游戏开发，当然也可以对角色做相关的调整，下面会介绍如何在编辑器内调整角色的属性。

---

<br>

## 常见角色属性：

在和平中有很多角色相关的属性，常见属性如下:

- 血量 血量上限
- 信号值 信号值上限
- 能量值 能量值上限
- 基础移动速度 疾跑移动速度 游泳移动速度 趴下移动速度 蹲下移动速度 蹲下疾跑速度

此外还有很多其他的属性，例如 氧气值，背包容量等等。

---

<br>

## 修改属性的方式

在编辑器中，我们主要有四种方式修改角色的属性：

- 主角蓝图
- Lua
- 技能系统
- buff系统
  <br>

#### 主角蓝图

可以在PlayerPawn中的 Attr Config中修改角色属性，也可以在 PlayerPawn中的 AttrModifyComp 组件中的 Attr Modify Config中修改角色属性，还有一些属性在对应功能组件上（例如最大游泳速度在STCharacterMovement上）。
![企业微信截图_16867108643901.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_16867108643901.png)
![企业微信截图_16867108736868.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_16867108736868.png)
![企业微信截图_16867108766707.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_16867108766707.png)
常见属性及修改位置：

| 属性 | 组件 | 分类 | 参数 |
| ------ | ------ | ------ | ------ |
| 血量 | - | Attr Config | Health |
| 血量上限 | - | Attr Config | Health Max |
| 信号值 | - | Attr Config | Signal HP |
| 信号值上限 | - | Attr Config | Signal HPMax |
| 能量值 | - | Attr Config | Energy - 当前能量值 |
| 能量值上限 | - | Attr Config | Energy - 最大能量值 |
| 标准速度 | - | Attr Config | Default Speed Value |
| 站立疾跑速度(增量) | AttrModifyComp | Attr Modify Config | Config Attr Modify List - [Attr Modify Item Name]Sprint [Attr Name]Walk Speed |
| 蹲下速度(增量) | AttrModifyComp | Attr Modify Config | Config Attr Modify List - [Attr Modify Item Name]Crouch [Attr Name]Walk Speed |
| 蹲下疾跑速度(增量) | AttrModifyComp | Attr Modify Config | Config Attr Modify List - [Attr Modify Item Name]CrouchSprint [Attr Name]Walk Speed |
| 趴下速度(增量) | AttrModifyComp | Attr Modify Config | Config Attr Modify List - [Attr Modify Item Name]Prone [Attr Name]Walk Speed |
| 趴下疾跑速度(增量) | AttrModifyComp | Attr Modify Config | Config Attr Modify List - [Attr Modify Item Name]Crawl [Attr Name]Walk Speed |
| 游泳标准速度 | STCharacterMovement | Character Movement:Swiming | Max Swim Speed |

<br>

#### Lua

可以使用 PlayerPawn属性系统 UGCPawnAttrSystem 修改相关角色属性，例如：

```
function PlayerPawn:ReceiveBeginPlay()
    self.SuperClass.ReceiveBeginPlay(self);

    if self:HasAuthority() then
        UGCPawnAttrSystem.SetSpeedScale(self,3)
    end
end
```

上述代码会在设置角色的移动速度总系数为3，从而玩家的正常移动快很多。<br>
更多更详细的属性设置API，请查阅相关API文档。
<br>

#### 技能系统

可以使用 技能系统中 人物相关的 事件节点 修改 角色属性，例如：<br>

- 可以使用 修改最大移动速度(UAESkillAction_ChangeMovSpeed) 事件节点修改技能释放对象的最大移动速度
  <br>

#### Buff系统

可以使用 Buff系统中 人物相关的 buff事件 修改 角色属性，例如：

- 可以使用 AttrModify 动态属性修改器 buff事件 修改 角色属性。

---

<br>

## 实战演练

下面我们以 修改蓝图属性 和 Lua 两种方式 为例演示一下如何修改角色属性。
<br>

#### 修改角色蓝图属性

1.根据系统模板工程 Template_demolition 创建工程之后，双击打开 Asset\Blueprint\BurstPlayerPawn：<br>
![企业微信截图_1686711023569.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_1686711023569.png)
2.找到组件 AttrModifyComp，修改其Attr Modify Config分类下的Config Attr Modify List，将其中的Attr Modify Item Name 为 Prone，Attr Name 为 WalkSpeed 的element 中的 Modifer Value 改成 0：<br>
![企业微信截图_16867110385264.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_16867110385264.png)
3.对游戏进行调试，你会发现你的角色现在趴下移动速度 和 标准速度一样快。

#### Lua修改角色属性

1.根据系统模板工程 Template_demolition 创建工程之后，双击打开 Asset\Blueprint\BurstPlayerPawn：<br>
![企业微信截图_16867110535013.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_16867110535013.png)
2.点击 Lua按钮，打开BurstPlayerPawn对应的角色Lua脚本：<br>
![企业微信截图_16867110677216.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_16867110677216.png)
3.在角色脚本中增加如下代码，然后保存关闭脚本：

```
function BurstPlayerPawn:ReceiveBeginPlay()
    self.SuperClass.ReceiveBeginPlay(self);

    if self:HasAuthority() then
        UGCPawnAttrSystem.SetSpeedScale(self,3)
    end
end
```

该代码在开始游戏的时候，在服务器端，设置了移动速度总系数为3。<br>
4.对游戏进行调试，你会发现你的角色现在移动速度比平时快了很多。

---

## 濒死救援设置

> 文档路径: 进阶内容 > GamePlay系统 > 角色系统 > 濒死救援设置

> 文档ID: 20516 | [官网原文](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=VEk08caL)

> 新增: 2026-12-01 11:17:47

# 濒死救援设置

可以在玩法通用设置里，找到濒死救援相关得配置项。
<br>
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/NX97Uimage.png)
<br>
![image (1).png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/dRG8Cimage%20(1).png)

## 配置项说明

| 面板显示名 | 默认值 | 说明 |
| --- | --- | --- |
| 救援是否会被打断 | true | 勾选后，若救援角色的移动距离超过【可移动距离】，救援会被打断。 |
| 可移动距离 | 120.0 | 救援期间角色允许移动的最大距离。仅在勾选【救援是否会被打断】时生效。 |
| 救援检测区半径 | 200.0| 救援检测扇形区域的半径。区域内有需要救援的队友时，会显示救援图标。 |
| 救援检测区域角度 | 120.0| 救援检测扇形区域的角度。 |
| 救援检测区域偏移 | 0.0 | 救援检测扇形区域相对于角色的位置偏移。 |
| 是否允许自救 | false | 勾选后，玩家进入濒死状态即可自救。 |
| 濒死无敌时间 |2.0 | 角色进入濒死状态后的无敌持续时间。 |
| 濒死呼吸值归零时间 | 20.0| 角色进入濒死状态后，在未受到攻击的情况下，呼吸值自动降至 0 所需的时间。 |
| 救援成功回复血量 | 常数[ 0.0 ] | 救援成功后，被救援角色恢复的血量。【可设置为：常数 、公式计算、lua方法】 |

---

## 物品掉落与保留

> 文档路径: 进阶内容 > GamePlay系统 > 角色系统 > 物品掉落与保留

> 文档ID: 20148 | [官网原文](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=dsy45nk6)

> 更新: 2025-06-25 18:10:05

**涉及API/标识符:** `DA_GameModeGeneral`, `IsSkipSpawnDeadTombBox`

# 物品掉落与保留

和平精英基于大逃杀玩法的机制设计，当玩家死亡时固定以死亡盒子的形式掉落背包物品，为了提高物品掉落策略的灵活性，在物资编辑器2.0的基础上对物品属性及掉落功能进行了扩展，允许开发者自定义玩家角色的物品掉落与保留规则。

<br>

## 设置死亡掉落类型

角色物品掉落特指玩家角色死亡时触发的掉落行为，因此需要先指定死亡掉落物品的形式。

点击编辑器菜单栏【玩法通用设置】按钮，在 ``DA_GameModeGeneral`` 数据资产蓝图中找到“Pawn”属性类目，该类别下定义了一个名为 ``玩家死亡掉落类型`` 的属性，该属性决定玩家角色死亡时是否允许掉落背包物品及掉落的形式，开发者需设置合适的掉落类型。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/UlDxKimage.png)

**生成死亡盒子**

默认的掉落类型，背包中能够掉落的物品都收集在盒子中，与和平精英的角色物品掉落方式保持一致。

![QQ2025624-212438-HD-ezgif.com-video-to-gif-converter.gif](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/V1cf2QQ2025624-212438-HD-ezgif.com-video-to-gif-converter.gif)

**散落**

能够掉落的物品将以可拾取物的形态分散掉落在角色死亡的位置附近。

![QQ2025624-211856-HD-ezgif.com-video-to-gif-converter.gif](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/4Do6LQQ2025624-211856-HD-ezgif.com-video-to-gif-converter.gif)

**不生成盒子也不散落**

设置为该类型将禁止角色掉落背包物品。

![QQ2025624-214634-HD-ezgif.com-video-to-gif-converter.gif](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/d0OlbQQ2025624-214634-HD-ezgif.com-video-to-gif-converter.gif)

<br>

## 配置物品掉落属性

各类物品模板属性的 [V2背包配置](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=a8WC2li6&autoJump=V2%E8%83%8C%E5%8C%85%E9%85%8D%E7%BD%AE) 类目中都具有 ``死亡物品掉落配置`` 属性，该属性决定了此类型的物品能否掉落或者保留，结合死亡掉落类型的组合配置可以实现不同的掉落与保留效果。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/u1MRvimage.png)

| |留在背包|掉落|直接删除|
|:-:|:-:|:-:|:-:|
|**生成死亡盒子**|保留|掉落|✖|
|**散落**|保留|掉落|✖|
|**不生成盒子也不散落**|保留|✖|✖|

<br>

## 注意事项

- 以上配置方式仅适用于 [物品编辑器](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=a8WC2li6) 创建的物品，且需要启用新的 [背包系统](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=OAv2Lp4x)；对于使用和平原生物品及经典背包的场景，仅支持控制是否生成死亡盒子，通过覆写 **UGCPlayerPawn** 的 ``IsSkipSpawnDeadTombBox`` 函数实现：
	```lua
	function UGCPlayerPawn:IsSkipSpawnDeadTombBox(EventInstigater)
    		return true
	end
	```
- 枪械的配件及子弹也属于独立的物品，因此需要配合枪械单独配置掉落属性，否则会出现保留或掉落效果不一致的现象

---

## 组队招募

> 文档路径: 进阶内容 > GamePlay系统 > 角色系统 > 组队招募

> 文档ID: 20485 | [官网原文](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=DBCEhcbv)

> 新增: 2026-10-20 10:05:16

**涉及API/标识符:** `bEnableRecruit`, `BP_TeamRecruit_PlayerComponent`, `Construct`, `CreateWidgetAsync`, `DeclarationIndex`, `FRecruitInfo`, `GP_TeamRecruit`, `InvitUIPath`, `IsCaptain`, `IsFull`, `IsGlobalScope`, `MainPartyUIPath`, `MemberCount`, `MemberIconURLList`, `Members`, `MemberUIDList`, `OnForwardClicked`, `ReceiveBeginPlay`, `ReceiveEndPlay`, `RecruitID`, `RecruitmentUIPath`, `RuleUIPath`, `ScreeningUIPath`, `SetData`, `TargetIndex`, `TeamDeclaration`, `TeamDeclarations`, `TeamPlayers`, `TeamTarget`, `TeamTargets`, `true`, `UGC_PartyTemplate_Invitation_UIBP`, `UGC_PartyTemplate_Recruitment_UIBP`, `UGC_PartyTemplate_Rule_UIBP`, `UGC_PartyTemplate_TeamScreening_UIBP`, `UGC_PartyTemplate_TeamUp_UIBP`, `UGCGameSystem.GetLocalPlayerController`, `UGCMultiMode.RequestMatch`, `UGCPartyComponent`, `UI.UISlot.MainUISlot_High`

# 组队招募

该模板提供和平精英局内组队大厅能力，包含招募列表、发布招募、申请入队、我的队伍管理、入队邀请与队伍语音联动，可供其他开发者下载导入使用，接入到具体的玩法当中，使用方法见下文。

## 功能详解

### 流程

```lua
 1  PC->>CMPT: ReceiveBeginPlay()
 2  CMPT->>CMPT: 注册 UGCTeamSystem 队伍委托
 3  CMPT->>Backend: GetGamePartPlayerComponent("TeamRecruit")
 4  Backend-->>CMPT: 返回招募组件
 5  CMPT->>Backend: 注册招募委托（查询结果/发布成功/撤回过期）

 6  Note over PC: 玩家打开组队大厅
 7  PC->>CMPT: Open()
 8  CMPT->>UI: CreateWidgetAsync(TeamUp_UIBP) + AddToSlot(MainUISlot_High, 10)
 9  CMPT->>Backend: QueryRecruitList(范围, 目标)
10  Backend-->>CMPT: OnQueryRecruitListResultDelegate(招募列表)
11  CMPT->>CMPT: 转换数据 + 过滤自己的队伍 + 失效暂留
12  CMPT->>UI: RefreshTeamList(teams)
13  CMPT->>UI: SetMyTeam(myTeamData)

14  Note over UI: 玩家点击发布招募
15  UI->>CMPT: PublishRecruit(宣言, 目标, 范围)
16  CMPT->>Backend: TeamRecruit.PublishRecruit()
17  Backend-->>CMPT: OnPublishRecruitSuccessDelegate
18  CMPT->>UI: OnRecruitmentPublished()

19  Note over UI: 玩家申请加入某队伍
20  UI->>CMPT: JoinRecruitedTeam(RecruitID)
21  CMPT->>Backend: TeamRecruit.JoinRecruitedTeam()
22  Backend-->>CMPT: OnTeamIDChangedDelegate
23  CMPT->>CMPT: 轮询等待队伍同步稳定
24  CMPT->>UI: SetMyTeam()
25  CMPT->>CMPT: 单人变有队友 → Close() 关闭大厅
```

### 模版结构

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/x6f5timage.png)

**A. 说明按钮**
展示组队功能的规则说明，已经有默认展示文案
**B. 队伍筛选按钮**
按钮常驻展示当前生效筛选条件，展示格式：【队伍发布范围】-【队伍目标】
点击后弹出筛选弹窗
**C. 刷新按钮**
点击立即触发队伍列表刷新
以匹配触发瞬间的队伍人数为第一优先级排序，排序优先级：三人缺一人队伍 ＞ 二人缺二人队伍 ＞ 单人队伍
当队伍人数相同时，按照招募发布时间进行排序，招募发布时间越接近匹配触发时间的队伍，展示优先级越高
**D. 队伍信息展示**
【发布范围】：展示队伍的招募范围
【队伍目标】：展示队伍的队伍目标
【队伍宣言】：展示队伍的招募宣言
**E. 队伍成员展示**
展示队伍内玩家头像
玩法接入玩家档案模版时，点击玩家头像，弹出玩家档案弹窗
**F. 申请入队按钮**
点击后触发申请入队流程
**G. 发布招募按钮**
点击后弹出发布招募弹窗

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/96fp4image.png)

**B1. 发布范围 勾选项**
提供本局、全局两个互斥勾选项，默认选中【本局】
**B2. 队伍目标 勾选项**
界面最多展示6个可勾选文案选项，选项互斥，默认选中首条内容

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/UDQGBimage.png)

**G1. 发布范围 勾选项**
同B1，提供本局、全局两个互斥勾选项，默认选中【本局】
**G2. 队伍目标 勾选项**
界面最多展示6个可勾选文案选项，选项互斥，默认选中首条内容
**G3. 队伍宣言 勾选项**
界面最多展示6个可勾选文案选项，选项互斥，默认选中首条内容
**G4. 发布招募按钮**
点击后发布招募

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/rMbiximage.png)

**H. 我的队伍-队伍信息展示**
【发布范围】：展示队伍的招募范围
【队伍目标】：展示队伍的队伍目标
【队伍宣言】：展示队伍的招募宣言
**I. 我的队伍-队伍成员展示**
展示队伍内玩家头像
玩法接入玩家档案模版时，点击玩家头像，弹出玩家档案弹窗
**J. 我的队伍-退队按钮**
点击后退出当前小队
**K. 撤回招募按钮**
点击后撤回当前招募

## 功能使用

**1. 下载并导入模板**
打开 UGC 编辑器资源商店，找到组队模板，点击下载导入工程。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/N9XrKimage.png)

**2. 添加组件到 PlayerController**
`UGCPartyComponent` 是一个 Actor 组件，**必须挂载在 UGCPlayerController 蓝图上**（组件内部通过 `GetOwner()` 获取 PC 并区分端）。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/RFvnAimage.png)
>挂载错误（如挂到 GameState / Pawn）会导致功能完全不可用。

**3. 配置组件的 UI 路径**
在组件的细节面板配置 5 个路径属性，详见下方「组件属性配置」章节。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/HBkKZimage.png)

**4. 添加 TeamRecruit 的 GamePart**
在玩法的 GamePart 配置中启用 `GP_TeamRecruit`。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/79SCfimage.png)
为确保组件可用，还需在 GamePart 的 Config 蓝图中手动将 `BP_TeamRecruit_PlayerComponent` 挂载到 PlayerController 上，并勾选属性复制（Replicates）。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/p83wtimage.png)
招募功能还需要满足以下运行条件：
- `bEnableRecruit` 配置为 `true`。
- `TeamPlayers` 配置为 2、3 或 4。（需关闭阶段匹配）
- `TeamDeclarations` 配置队伍宣言，最多 6 条，每条最多 6 个中文字符。
- `TeamTargets` 配置队伍目标，最多 6 条，每条最多 4 个中文字符。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/TKjPXimage.png)

>未启用时招募功能整体不可用，日志会打印 获取失败 (GP_TeamRecruit 可能未配置?)。

**5. 配置招募文案**
在 `GP_TeamRecruit` 配置中填写：
|配置项|说明|
|-|-|
|`bEnableRecruit`|是否启用招募|
|`TeamTargets`|队伍目标文案，最多 6 条|
|`TeamDeclarations`|队伍目标文案，最多 6 条|

文案数量决定 UI 上显示的选项数量，未配置的选项会自动隐藏。序号从 1 开始。

**6. 启动游戏测试**
启动游戏后调用 `UGCPartyComponent:Open()` 即可打开组队大厅。

```lua
local PC = UGCGameSystem.GetLocalPlayerController()
local PartyComp = PC and PC:GetComponentByClass(UGCPartyComponent)
if PartyComp then PartyComp:Open() end
```
>PS：在 UGC PIE 测试环境中可能无法获取完整队伍数据，建议接入具体玩法后多人实测。

**7. 实现「前往」按钮**
模板未实现满员后的「前往」逻辑（`OnForwardClicked` 为 TODO），需按自己玩法补充，详见下方「注意事项」第 5 条。

### 组件属性配置

组件 `UGCPartyComponent` 的细节面板属性，5 个路径全部必填，缺省则对应界面打不开。

|属性|指向的蓝图|缺省后果|
|-|-|-|
|`MainPartyUIPath`|`UGC_PartyTemplate_TeamUp_UIBP`|组队大厅打不开|
|`ScreeningUIPath`|`UGC_PartyTemplate_TeamScreening_UIBP`|筛选弹窗打不开|
|`RecruitmentUIPath`|`UGC_PartyTemplate_Recruitment_UIBP`|招募弹窗打不开|
|`RuleUIPath`|`UGC_PartyTemplate_Rule_UIBP`|规则弹窗打不开|
|`InvitUIPath`|`UGC_PartyTemplate_Invitation_UIBP`|收到邀请无弹窗|

#### UI 挂载方式

所有界面统一挂到和平 UI 挂点槽位 `UI.UISlot.MainUISlot_High`，移除用 `RemoveFromParent()`。

|界面|ZOrder|
|-|-|
|组队大厅主界面|10|
|筛选 招募 规则弹窗|15|
|入队邀请弹窗|20|

### 数据结构说明

#### 我的队伍数据

组件通过 `SetMyTeam(myTeamData)` 下发给主界面。

|字段|类型|说明|
|-|-|-|
|`Members`|table[]|成员列表，队长在前|
|`MemberCount`|number|当前成员数|
|`IsCaptain`|boolean|本地玩家是否队长|
|`IsFull`|boolean|是否已满员|
|`IsGlobalScope`|boolean|招募范围（仅已发布招募时携带）|
|`TargetIndex`|number|队伍目标文案序号（仅已发布时携带）|
|`DeclarationIndex`|number|队伍宣言文案序号（仅已发布时携带）|

`Members` 成员结构：`{ UID, PicUrl, IsCaptain }`

#### 招募队伍数据

组件通过 `RefreshTeamList(teamDataList)` 下发给主界面。

|字段|类型|说明|
|-|-|-|
|`RecruitID`|string|招募 ID，申请入队时使用|
|`IsGlobalScope`|boolean|招募范围|
|`TargetIndex`|number|队伍目标序号|
|`DeclarationIndex`|number|队伍宣言序号|
|`Members`|table[]|成员列表，首位为队长|
|`MemberCount`|number|成员数|

#### 招募信息（内核原始结构）

GamePart 返回的 `FRecruitInfo`，组件内部会转换为上表的招募队伍数据。

|字段|类型|说明|
|-|-|-|
|`RecruitID`|string|招募 ID|
|`MemberUIDList`|number[]|成员 UID 列表|
|`MemberIconURLList`|string[]|成员头像 URL 列表|
|`TeamTarget`|string|队伍目标文案|
|`TeamDeclaration`|string|队伍宣言文案|
|`IsGlobalScope`|boolean|招募范围|

### 组件接口

#### 界面控制

|函数|说明|
|-|-|
|`Open()`|打开组队大厅，复用已有实例并触发 5 秒刷新冷却|
|`Close()`|关闭大厅（隐藏不销毁），并关闭筛选/招募弹窗|
|`OpenFilter()`|打开筛选弹窗（与大厅共用刷新冷却）|
|`CloseFilter()`|关闭筛选弹窗并销毁|
|`OpenRecruitment()`|打开发布招募弹窗（复用单例，保留冷却状态）|
|`CloseRecruitment()`|关闭招募弹窗（隐藏不销毁，保留冷却）|
|`OpenRule()`|打开规则说明弹窗|
|`OpenPlayerProfile(UID)`|打开玩家档案（需接入 PlayerProfileManager GamePart，点击自己会被拦截）|

#### 招募与队伍操作

|函数|返回值|说明|
|-|-|-|
|`PublishRecruit(DeclarationIndex, TargetIndex, IsGlobalScope)`|-|发布招募，序号 1~6，30 秒冷却|
|`RevokeRecruitment()`|-|撤回招募|
|`JoinRecruitedTeam(RecruitID)`|-|申请加入队伍，**5 秒冷却**|
|`RequestRefreshTeamList(filter)`|-|查询招募列表，**5 秒冷却**。`filter={IsGlobalScope, TargetIndex}`，传 nil 沿用上次条件|
|`IsRecruiting()`|boolean, goalIdx, declIdx, isGlobal|查询是否处于招募状态|
|`ExitTeam()`|-|退出队伍，会先复位招募按钮再轮询确认|
|`GetMaxTeamSize()`|number|获取玩法队伍人数上限，获取失败回退 4|

#### 冷却查询

|函数|返回值|说明|
|-|-|-|
|`CanPublishRecruit()`|number|发布冷却剩余秒数，0 表示可发布|
|`CanRefreshList()`|number|刷新冷却剩余秒数，0 表示可刷新|
|`CanJoinTeam()`|number|申请冷却剩余秒数，0 表示可申请|
|`GetRefreshCooldownRemain()`|number|同 `CanRefreshList()`|
|`GetPublishCooldownRemain()`|number|同 `CanPublishRecruit()`|
|`IsRefreshCooling()`|boolean|是否刷新冷却中|
|`IsApplyCooling()`|boolean|是否申请冷却中|

>冷却时长由服务端控制（发布 30 秒、刷新 5 秒、申请 5 秒），Lua 层只能查询，**无法修改**。组件采用每秒轮询内核的方式同步倒计时。

#### 文案读取

|函数|返回值|说明|
|-|-|-|
|`GetGoalText(idx)`|string|读取队伍目标文案（从 GP 配置，带缓存）|
|`GetDeclText(idx)`|string|读取队伍宣言文案（从 GP 配置，带缓存）|
|`GetScopeText(isGlobalScope)`|string|返回「全局」/「本局」|

#### UI 回调接口

UI回调接口整合

|函数|调用时机|
|-|-|
|`SetMyTeam(myTeamData)`|我的队伍数据刷新|
|`RefreshTeamList(teamDataList)`|招募列表查询完成|
|`SetFilterLabel(isGlobalScope, goalIdx)`|筛选条件变化|
|`SetRefreshCooldown(remain)`|刷新按钮冷却变化|
|`OnMemberJoined(memberData)`|新成员加入|
|`OnMemberAvatarUpdated(UID, PicUrl)`|头像兜底补拉成功|
|`OnRecruitmentPublished(scopeIdx, goalIdx, declIdx)`|发布招募成功|
|`OnRecruitmentRevoked()`|招募被撤回或过期|
|`ResetRecruitState()`|重置招募按钮状态|

筛选弹窗需实现 `SetPartyComponent(component)`、`SetConfirmCooldown(remain)`；招募弹窗需实现 `SetPartyComponent(component)`、`OnPublishCooldownTick(remain)`。

### 界面功能说明

#### 组队大厅主界面

顶部为「我的队伍」区域（永远显示，每人初始都有局内队伍，含最多 4 个成员头像）；下方为可加入的招募队伍列表，最多展示 5 条，按成员数降序排列，无队伍时显示空状态提示。

底部按钮区为状态机，**仅队长可见**，队员整体隐藏：
|条件|显示按钮|
|-|-|
|队伍已满员|前往|
|已发布招募|撤回招募|
|其他|发布招募|

另有刷新（带冷却倒计时）、筛选、规则说明、退出队伍按钮。

#### 筛选弹窗

可筛选「发布范围」（本局/全局）与「队伍目标」，两组各自互斥且必选一项。支持筛选记忆，重开弹窗自动恢复上次勾选。确定按钮与大厅刷新共用同一冷却。

#### 招募弹窗

可勾选「发布范围」「队伍目标」「队伍宣言」三组，各自互斥必选，默认勾选每组首项。发布按钮带 30 秒冷却倒计时，冷却中置灰。

#### 邀请弹窗

收到入队邀请时自动弹出，展示邀请者头像与昵称，可同意或拒绝。


## 注意事项

**1. 阶段匹配与队伍人数（重要限制）**
组队模板目前仅适用于「未开启阶段匹配」的玩法，请不要开启阶段匹配
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/nXKTkimage.png)

|玩法配置|表现|
|-|-|
|未开启阶段匹配|人数上限正确，招募与满员判定正常|
|开启阶段匹配，各阶段人数**不同**|满员判定错误。例如实际匹配进 2 人阶段，模板仍按 4 人判定未满员，导致队伍已满却仍显示「发布招募」；反之则会提前误判满员而显示「前往」，招募流程走不下去|

建议：
- 若玩法不需要阶段匹配，保持关闭即可，模板开箱可用。
- 若必须开启阶段匹配且各阶段人数不同，需要自行扩展模板：在匹配成功后依据实际开局人数动态确定上限，而不是依赖 `GetTeamPlayersNumber()`。

**2. 局内邀请额外前置**

- 邀请同 DS 玩家：需开启聊天 + 开启本局频道或私聊频道
- 邀请大厅好友：需开启聊天 + 开启好友频道

**3. 组件为纯客户端组件**
服务端实例在 `ReceiveBeginPlay` 中直接返回，不做任何注册。所有 UI 与招募方法仅在客户端有效，请勿在服务端调用。

**4.「前往」按钮需自行实现**
模板的 `OnForwardClicked` 为 TODO 空实现，需按玩法自行补充（发起匹配、传送、开始玩法等）。
>若使用 `UGCMultiMode.RequestMatch`，注意第一个参数是 **SubModeID** 而非大厅 ModeID；服务器会校验发起者身份，非队长或队伍状态不符会返回 `not-leader`，客户端提示「你当前不是队长，不能点击匹配」。

**5. 邀请弹窗的数据时序**
`CreateWidgetAsync` 异步创建，`SetData` 可能先于 `Construct` 执行导致昵称被蓝图默认值覆盖。模板通过 `Construct` 后重新应用数据修复。重构该界面时**必须保留**此机制。

## 常见问题解答

**Q：招募列表一直为空？**
依次排查：① 日志是否出现 `GP_TeamRecruit` 可能未配置，是则检查 GamePart；② 是否配置了 `TeamTargets`/`TeamDeclarations` 文案；③ 是否真的没人发布招募（建议双客户端实测）；④ 是否被「自己的队伍」过滤（日志会打印 **过滤自己的队伍**）。

**Q：点击发布招募没反应？**
检查是否处于 30 秒发布冷却（`CanPublishRecruit() > 0`），以及是否配置了宣言/目标文案。

**Q：队伍只有我一个人却显示满员？**
见下方「注意事项」第 2 条，多为 `GetTeamPlayersNumber()` 返回值与配置不符，搜日志 `[ModeCheck]` 确认。

**Q：界面打不开？**
检查组件的 5 个 UI 路径属性是否全部配置，以及组件是否挂在 PlayerController 上。日志会打印对应路径为空的提示。

**Q：队员看不到队长发布的招募？**
队长视角用本地发布缓存，队员视角用内核 `IsRecruiting()` 查询。若队员看不到，说明内核侧招募状态尚未同步。

**Q：头像显示不出来？**
跨 DS 加入的成员需等待 PlayerState 生成，模板有快速重试与持续兜底补拉。日志关键字：**头像兜底补拉成功**。

**Q：切 DS 后功能异常？**
模板有自愈机制，检查日志是否出现 **获取成功**、**已加载**，**补注册**。若自定义扩展过组件，检查是否遗漏 `ReceiveEndPlay` 清理。

**Q：我的队伍成员头像只有 4 个槽位，能改吗？**
主界面提供 4 个头像槽位。若玩法队伍人数上限超过 4，需自行扩展 UI 槽位与头像刷新逻辑。

## 日志关键字速查

组件日志 TAG 为 `[UGCPartyComponent]`，界面为 `[TeamUp_UIBP]` 等。

|关键字|含义|
|-|-|
|`[ModeCheck] ModeID=x, GetTeamPlayersNumber=y`|模式 ID 与队伍人数，调试人数上限用|
|`获取失败 (GP_TeamRecruit 可能未配置?)`|GamePart 未启用|
|`GetGamePartConfig('TeamRecruit').TeamTargets 不可用`|招募文案未配置|
|`!!! 招募组件不可用，xxx失败`|招募组件获取失败|
|`过滤自己的队伍 RecruitID=xxx`|自己的队伍被过滤（正常）|
|`筛选条件变化，丢弃旧缓存`|切换筛选，缓存清空（正常）|
|`头像兜底补拉成功 UID=xxx`|跨 DS 头像补拉成功|
|`OnForwardClicked (TODO)`|前往按钮未实现，需自行补充|
|`not-leader`|服务器拒绝匹配请求（非队长或队伍状态不符）|

---

## 角色AI托管

> 文档路径: 进阶内容 > GamePlay系统 > 角色系统 > 角色AI托管

> 文档ID: 20466 | [官网原文](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=51b6RpIa)

> 新增: 2026-09-15 14:31:59

**涉及API/标识符:** `PlayerController`, `UE.IsValid`, `UGCGame.UGCPlayerAIHostComponent`, `UGCPlayerAIHostComponent`, `UGCPlayerPawn`

# 角色AI托管

## 概述

游戏中常见的自动战斗、自动寻路相关功能，会使得玩家操作的角色临时处于托管状态，并按一定预设好的行为逻辑自动行动，在这个过程中，玩家如果进行了任何操作，就又会恢复手动操作。在绿洲编辑器下，欲实现这样一套功能，可以使用新提供的 `UGCPlayerAIHostComponent` 来解决。角色AI托管依赖导航网格系统作为前提，具体配置方式请参考[导航网格](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=3cTqxkya)。

## 添加UGCPlayerAIHostComponent组件

在 `PlayerController` 蓝图中添加 `UGCPlayerAIHostComponent` 组件

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/WcoA6image.png)


给PlayerController挂载了该组件后，且调用接口激活了该组件的托管模式后，角色就会使用配置的行为树里的行为逻辑，进行托管操作了。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/LqKroimage.png)

|参数|说明|
|-|-|
|AIHostBTAsset|AI托管组件默认运行的行为树。托管时，会启用该行为树，则玩家角色会以该行为树的配置行为逻辑自动执行相应行为。也可以默认不配置，运行时动态传进去——用于控制不同需求下可能需要用不同的行为树的情况（比如自动战斗、自动寻路应该是俩不同的行为树）|
|没有操作自动托管|如果玩家在自由操作模式下，如果经过一段时间没有操作，是否自动进入托管状态|
|任一操作退出托管|玩家在托管状态下，如果进行了任一一个操作，会直接退出托管，恢复自由操作|
|进入托管挂机时间|自由操作模式下，没有操作自动进入托管的时间|
|踢出对局托管时间|玩家进入托管了多久后，会自动踢出对局|

## 制作玩家托管使用的行为树

制作玩家托管行为树的方案和制作怪物行为树的原理类似。但需要注意的是，并非所有节点都能在玩家托管行为树中使用，对于此种行为树，可参考现成提供好的一个自动战斗行为树资产。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/NlTPeimage.png)
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/HlTz5image.png)

将刚才制作好的行为树添加到组件上

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/Ka1a7image.png)

## 通过技能开/关托管功能

在**技能编辑器**中的 自动战斗 模板下创建托管技能模板，并将创建好的[技能添加](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=Yg3yp6_y&autoJump=%E6%B7%BB%E5%8A%A0%E6%8A%80%E8%83%BD)到 `UGCPlayerPawn` 蓝图上。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/2prA0image.png)
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/JaTXgimage.png)
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/J0QsXimage.png)

完成技能配置后启动调试效果如下：

![2026-08-1917-45-16-ezgif.com-video-to-gif-converter.gif](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/WPD1r2026-08-1917-45-16-ezgif.com-video-to-gif-converter.gif)
## 手动调用API开/关托管功能

### 获取AI托管组件

``` Lua
    local Controller = OwnerActor:GetControllerSafety()
    if not UE.IsValid(Controller) then
        return nil
    end

    local AIHostCompClass = LoadClass("/Script/UGCGame.UGCPlayerAIHostComponent")
    if not AIHostCompClass then
        print('AIHostCompClass is Not Valid.............')
        return nil
    end

    local AIHostComp = Controller:GetComponentByClass(AIHostCompClass)
    if not UE.IsValid(AIHostComp) then
        print('AIHostComp is Not Valid.............')
        return nil
    end

return AIHostComp
```

### 开启托管并透传行为树

``` Lua
	--服务端调用
 local HostComp = self:GetAIHostComponent(self:GetOwnerActor())
 if UE.IsValid(HostComp) then
     --HostComp:ServerRequestStartAIHosting()
     HostComp:StopAIHosting()
     HostComp.AIHostBTAsset = self.AutoCombatBTAsset
     --HostComp.bAutoStartAIHost = true
     HostComp:StartAIHosting()
end
```
### 退出托管

``` Lua
--服务端调用
local HostComp = self:GetAIHostComponent(self:GetOwnerActor())
if UE.IsValid(HostComp) then
    print('test432 StopAIHosting')
    HostComp:StopAIHosting()
    --HostComp.bAutoStartAIHost = false
end
```

#### 没有操作自动托管

如果需要使用该功能，不建议直接在组件上开启该选项，因为一旦开启，由于组件是持续生效的，则会导致玩家在进入游戏后，只要没有操作一段时间就进入托管状态。（当然如果就是需要这种效果也可以这么使用。）通常还是建议，组件上默认关闭，开启了托管模式后，再打开该开关，关闭了托管模式，同时也将该开关关掉。

``` Lua
local HostComp = self:GetAIHostComponent(self:GetOwnerActor())
if UE.IsValid(HostComp) then
    HostComp.bAutoStartAIHost = true
end
```

---

## 角色Avatar复制

> 文档路径: 进阶内容 > GamePlay系统 > 角色系统 > 角色Avatar复制

> 文档ID: 20228 | [官网原文](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=ZyYxc29N)

> 新增: 2026-10-16 10:26:02

**涉及API/标识符:** `ClientShowAvatar`, `PlayAnim`, `ServerShowAvatar`, `UE.LoadObject`, `UGCCharAvatarShowcaseActor`, `UGCGameSystem.GetLocalPlayerController`, `UGCGameSystem.GetUIDByPlayerController`, `UGCObjectUtility.FindObject`, `UGCPlayerController.lua`, `UnrealNetwork.CallUnrealRPC`

# 角色Avatar复制

编辑器已提供专用于玩家角色Avatar的展示Actor，该Actor属于静态物件，开发者可通过调用特定的API将玩家角色的Avatar复制到此物件中，以实现展示角色Avatar的效果。

![ScreenShot_2025-10-21_103538_182.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/TPMxnScreenShot_2025-10-21_103538_182.png)

<br>

## 添加Avatar展示Actor

在【模式】中搜索“UGCClientAvatarShowcaseActor_Base_BP”，将该Actor放置在场景中。

![Avater-加入avatar.drawio.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/2IT0cAvater-%E5%8A%A0%E5%85%A5avatar.drawio.png)

<br>

## 复制Avatar

Avatar展示Actor可用于展示角色Avatar，通过API调用实现，目前提供两种方法，适用于不同场景需求：

|方法|生效范围|适用场景|
|:-:|:-:|-|
|[ClientShowAvatar](https://developer.gp.qq.com/api/#/searchContent/UGCCharAvatarShowcaseActor?classDetailShow=true&path=class%2Fdetail%2FOthers%2FUGCCharAvatarShowcaseActor.json&isSelect=1&apiEnc=%5B%22%E7%B1%BB%22%5D&apiLabel=UGCCharAvatarShowcaseActor&autoJump=ClientShowAvatar)|客户端|适用于小场景展示，确保需展示的角色在当前客户端视野范围内且未被剔除|
|[ServerShowAvatar](https://developer.gp.qq.com/api/#/searchContent/UGCCharAvatarShowcaseActor?classDetailShow=true&path=class%2Fdetail%2FOthers%2FUGCCharAvatarShowcaseActor.json&isSelect=1&apiEnc=%5B%22%E7%B1%BB%22%5D&apiLabel=UGCCharAvatarShowcaseActor&autoJump=ServerShowAvatar)|服务器|适用于大场景展示，可确保所有客户端都能看到Avatar展示，需展示的角色不受视野限制|

以下为使用示例，界面设计如下：

![Avater-第 9 页.drawio.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/p42SMAvater-%E7%AC%AC%209%20%E9%A1%B5.drawio.png)

为按钮添加对应功能逻辑，点击“ClientShowAvatar”按键的执行代码如下:

``` lua
--Main.lua部分代码

function MainUI:ButtonClientShowAvatarOnClicked()
	ugcprint("客户端执行展示角色");
	--根据ID名称获取Actor
  local AvatarDisplayActor = UGCObjectUtility.FindObject("AvatarDisplayActor");
	--获取客户端当前的 PlayerController
  local PlayerController = UGCGameSystem.GetLocalPlayerController();
	--获取PlayerController对应的Uid
	local Uid = UGCGameSystem.GetUIDByPlayerController(PlayerController);
	--根据Uid展示对应玩家形象（客户端执行）
  AvatarDisplayActor:ClientShowAvatar(Uid);
	return nil;
end

```

点击“ServerShowAvatar”按键的执行代码如下:

``` lua
--Main.lua部分代码

function MainUI:ButtonServerShowAvatarOnClicked()
	ugcprint("服务器执行展示角色");
	--获取客户端当前的 PlayerController
  local PlayerController = UGCGameSystem.GetLocalPlayerController();
	--调用PlayerController的ServerRPC函数
  UnrealNetwork.CallUnrealRPC(PlayerController, PlayerController, "ShowAvatarByServer");
	return nil;
end

--UGCPlayerController.lua部分代码

--接收RPC调用
function UGCPlayerController:GetAvailableServerRPCs()
	return
  "ShowAvatarByServer"
end

function UGCPlayerController:ShowAvatarByServer()
  --根据ID名称获取Actor
  local AvatarDisplayActor = UGCObjectUtility.FindObject("AvatarDisplayActor");
  --获取PlayerController对应的Uid
	local uid = UGCGameSystem.GetUIDByPlayerController(self);
  --根据Uid展示对应玩家形象（服务器执行）
  AvatarDisplayActor:ServerShowAvatar(uid);
end

```

调试效果如下，点击“ClientShowAvatar”按键，Avatar展示Actor显示当前玩家的角色Avatar。

![avt显示客户端.gif](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/WxwA6avt%E6%98%BE%E7%A4%BA%E5%AE%A2%E6%88%B7%E7%AB%AF.gif)

如果在需展示的角色被剔除时再点击“ClientShowAvatar”按键，Avatar展示Actor不会显示Avatar。

![ScreenShot_2025-10-20_150428_271.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/5KKMfScreenShot_2025-10-20_150428_271.png)

点击“ServerShowAvatar”按键，Avatar展示Actor显示当前玩家的角色Avatar，无论角色是否被剔除。

![avt显示服务端.gif](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/8HZ4Lavt%E6%98%BE%E7%A4%BA%E6%9C%8D%E5%8A%A1%E7%AB%AF.gif)
![ScreenShot_2025-10-20_150445_218.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/UYpFNScreenShot_2025-10-20_150445_218.png)

<br>

## 播放角色动画

[PlayAnim](https://developer.gp.qq.com/api/#/searchContent/UGCCharAvatarShowcaseActor?classDetailShow=true&path=class%2Fdetail%2FOthers%2FUGCCharAvatarShowcaseActor.json&isSelect=1&apiEnc=%5B%22%E7%B1%BB%22%5D&apiLabel=UGCCharAvatarShowcaseActor&autoJump=PlayAnim) 方法可控制Avatar展示Actor循环播放或停止指定动画。以下为使用示例，界面设计如下：

![Avater-第 7 页 的副本.drawio.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/RvPHJAvater-%E7%AC%AC%207%20%E9%A1%B5%20%E7%9A%84%E5%89%AF%E6%9C%AC.drawio.png)

为按钮添加对应功能逻辑，部分代码如下：

``` lua
--Main.lua部分代码

function MainUI:ButtonPlayAnimOnClicked()
	ugcprint("播放动画");
	--根据路径加载动画资源（该路径对应动画序列“准备待机动作1”）
  local Animation = UE.LoadObject('/Game/Arts_Player/Characters/Animation/Shared_Anim/Loading/004/DianFengSai_P1_Idle.DianFengSai_P1_Idle');
	--根据ID名称获取Actor
	local AvatarDisplayActor = UGCObjectUtility.FindObject("AvatarDisplayActor");
	--循环播放动画
	AvatarDisplayActor:PlayAnim(Animation, true);
	return nil;
end

function MainUI:ButtonStopAnimOnClicked()
	ugcprint("停止动画");
	--根据路径加载动画资源（该路径对应动画序列“准备待机动作1”）
  local Animation = UE.LoadObject('/Game/Arts_Player/Characters/Animation/Shared_Anim/Loading/004/DianFengSai_P1_Idle.DianFengSai_P1_Idle');
	--根据ID名称获取Actor
	local AvatarDisplayActor = UGCObjectUtility.FindObject("AvatarDisplayActor");
	--停止播放动画
	AvatarDisplayActor:PlayAnim(Animation, false);
	return nil;
end

```

Avatar展示Actor显示Avatar后，点击“PlayAnim”按键，该Actor会循环播放指定动画。

![_20260928_153720-ezgif.com-video-to-gif-converter.gif](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/6dWAT_20260928_153720-ezgif.com-video-to-gif-converter.gif)

点击“StopAnim”按键，该Actor播放一次指定动画后停止。

![停止播放2.gif](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/7gpGn%E5%81%9C%E6%AD%A2%E6%92%AD%E6%94%BE2.gif)

---

## 角色出生点

> 文档路径: 进阶内容 > GamePlay系统 > 角色系统 > 角色出生点

> 文档ID: 362 | [官网原文](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=a1flPIuv)

> 更新: 2025-06-19 11:33:39

**涉及API/标识符:** `BP_PlayerStartManager`, `BP_STPlayerStart`, `ComponentManager`, `DebugPlayerSettings`, `GetUGCModePlayerStart`, `PlayerBornPointID`, `PlayerStartManager`, `UGCGameMode`, `UGCGameSystem.GameState`

#  角色出生点

在绿洲启元编辑器中，开发者可以放置角色出生点来划定玩家们的出生位置，也可以通过配置不同的ID属性，以决定不同队伍在地图上的出生位置。

<br>

## 创建出生点

出生点是一种名为 ``BP_STPlayerStart`` 的蓝图，该蓝图有三种获取方式：模式面板、资源目录及蓝图创建。

**模式面板**

点击编辑器的菜单栏 ``窗口 -> 模式``，可以开启模式面板：

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/yDq1kimage.png)

在模式面板中搜索“PlayerStart”即可找到该蓝图：

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/H1EB8image.png)

> 另一个“PlayerStart”为UE原生的出生点蓝图，不建议使用

**资源目录**

在资源目录下也可以通过“PlayerStart”查找到该蓝图：

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/obdLeimage.png)

**蓝图创建**

在工程任意目录下右键点击 ``Blueprint Class``，搜索“PlayerStart”找到该蓝图，选中后即可创建出生点蓝图：

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/H3ztqimage.png)

以上任意方式获得出生点蓝图后，将该蓝图放置在关卡中合适的位置进行实例化，PlayerPawn会根据该出生点结合指定规则进行出生。

![企业微信截图_1686711110328.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_1686711110328.png)

<br>

## 配置出生规则

玩家角色的出生规则一般由开发者定义，如果关卡场景中存在多个出生点蓝图实例，且未实现出生逻辑，则默认会从多个出生点内随机一个点位进行出生；当玩法中存在多个阵营时，开发者需要实现出生规则以避免不同阵营的玩家出生在同一点位。

**1. 设置PlayerBornPointID**

出生点蓝图的 ``PlayerBornPointID`` 属性标识该出生点用于带有指定ID的玩家出生，常见的做法是将该属性值设置为队伍ID。

![企业微信截图_168671112293.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_168671112293.png)

**2. 创建及配置PlayerStartManager**

``PlayerStartManager`` 负责管理出生规则，具体的逻辑实现都写在该类文件中。

右键点击 ``Blueprint Class``，搜索“PlayerStartManager”，找到名为 ``BP_PlayerStartManager`` 的组件，选择创建并命名为“MyStartManager”。

![企业微信截图_16867111639124.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_16867111639124.png)

打开工程Blueprint目录下的 ``UGCGameMode`` 蓝图，在【细节面板】中找到``ComponentManager``属性，展开 ``GMComponentManager/ComponentConfigs`` 子属性，添加一个配置项，并设置以下参数：
- SubSystemId：ESSPlayerStartManager
- SubSystemClass：MyStartManager

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/MfDiVimage.png)

**3. 实现自定义出生规则**

双击打开MyStartManager蓝图，点击组件菜单栏的“Lua”按钮，打开MyStartManage类脚本文件：

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/2LoOyimage.png)

``GetUGCModePlayerStart`` 函数可以覆写出生规则，以下为示例：

```lua
--角色出生点管理器
local MyStartManager = {};

function MyStartManager:GetUGCModePlayerStart(Controller)

    --标记当前属于服务器还是客户端
    if UGCGameSystem.GameState:HasAuthority() == true then
        print("MMG_Lua MyStartManager:GetUGCModePlayerStart Server");
    else
        print("MMG_Lua MyStartManager:GetUGCModePlayerStart Client");
    end

    --获取当前控制器的玩家状态（PlayerState）
    local PlayerState = Controller.PlayerState;

    --PlayerState为空时，打印警告
    if PlayerState == nil then
        print( "Error: MyStartManager:GetUGCModePlayerStart PlayerState is nil!");
    end

    --根据玩家团队编号获取玩家出生点（PlayerStart）
    local SelectedPlayerStart = self:FindPlayerStartByBornPointID(PlayerState.TeamID, true);--当一个出生点已经被使用过一次，用于出生玩家时，自动寻找其他未被使用的出生点

    --打印当前玩家的队伍编号（TeamID）
    print(string.format("MMG_Lua MyStartManager:GetUGCModePlayerStart PlayerState.TeamID[%s]", PlayerState.TeamID));

    --若找到玩家出生点（PlayerStart），打印当前玩家出生点名称和对应BornID，否则输出错误信息
    if SelectedPlayerStart ~= nil then
        print(string.format("MyStartManager:GetUGCModePlayerStart SelectedPlayerStart[%s] BornID[%d] PlayerID[%s]",
        KismetSystemLibrary.GetObjectName(SelectedPlayerStart), SelectedPlayerStart.PlayerBornPointID, Controller.PlayerKey));
        --设置当前PlayerStart被占用
        SelectedPlayerStart:SetMarkOccupied();
        print(string.format( "PlayerStartOccupied?[%s]",SelectedPlayerStart:IsMarkOccupied()));
        return SelectedPlayerStart;
    else
        print("Error: MyStartManager:GetUGCModePlayerStart SelectedPlayerStart is nil!");
    end

    return nil;
end

return MyStartManager;
```

> 玩家复活时，也是通过GetUGCModePlayerStart函数决定复活点，因此需要在该函数内对初始出生和复活按需区分处理逻辑


<br>

## 运行调试

在 ``DebugPlayerSettings`` 面板中设置好队伍数量及每队的玩家数量后，点击“调试”按钮即可查看最终出生效果。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/gbLtVimage.png)

![企业微信截图_1686711975945.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_1686711975945.png)

---

## 角色操作预设编辑器

> 文档路径: 进阶内容 > GamePlay系统 > 角色系统 > 角色操作预设编辑器

> 文档ID: 20510 | [官网原文](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=KeBd8-3z)

> 新增: 2026-12-01 11:17:39

**涉及API/标识符:** `UGCMathUtility.AddVector`, `UGCMathUtility.ClampVectorSize`, `UGCMathUtility.DotVector`, `UGCMathUtility.FClamp`, `UGCMathUtility.MakeRotFromX`, `UGCMathUtility.MakeVector`, `UGCMathUtility.MultiplyVector`, `UGCMathUtility.Normal`, `UGCMathUtility.SubtractVector`, `UGCMathUtility.VSize`

# 角色操作预设编辑器

## 功能用途

用于灵活定制游戏内的移动、相机规则，通过配置该预设里的参数，可灵活配置出俯视角、横板等不同品类游戏的移动、相机逻辑，除此以外可以用来实现一些特殊的移动模式，如飞行、滑翔等；启用一个新的操作预设，意味着将覆盖和平原本的移动、相机逻辑，启用操作预设配置的移动、相机逻辑。

## UI配置

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/fxsU3image.png)
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/XNurSimage.png)
MainUIClass：启用该操作预设会加载的WidgetLayout，当操作预设失效后还原。

## 移动配置

在角色编辑器中创建预设
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/ztXxXimage.png)
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/jt6npimage.png)
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/N6lk7image.png)
前后/左右/上下输入Tag：代表移动输入从哪个输入中获取值，通常情况下不需要配置，直接复用即可。

移动模式：和平默认移动/自定义Flying/自定义locomotion。和平默认移动：获取到移动输入后，按照和平默认的规则计算速度并进行移动。自定义Flying/自定义Locomotion：即和平默认移动规则不会生效，需要在代码里自己获取到移动输入，并计算返回最终速度，后文将详细介绍如何进行自定义移动。

移动朝向模式：朝向观察方向/朝向运动方向（不带俯仰）/朝向运动方向（带俯仰）/自定义朝向。**朝向观察方向**：在移动的过程中，角色的朝向始终朝向相机方向。**朝向运动方向（不带俯仰）**：在移动的过程中，角色的朝向会逐渐朝向移动方向，但会忽略移动方向的Z轴分量。**朝向运动方向（带俯仰）**：在移动的过程中，角色的朝向会逐渐朝向移动方向，但会考虑移动方向的Z轴分量。**自定义朝向**：默认不会有任何规则影响角色朝向，需要在代码里自己根据规则计算角色朝向并调用接口进行改变。

转向插值速度：在朝向运动方向（不带俯仰）/朝向运动方向（带俯仰）两种模式下，朝向不是瞬间转向移动方向的，而是会进行插值逐渐转向目标朝向，该速度配置即为插值速度。

**是否启用（站/蹲/趴）**：仅针对和平默认移动生效。该配置决定在默认移动逻辑下，是否要启用对应的移动行为，但需要注意的是，该配置项不会屏蔽UI，如果需要屏蔽UI，还是需要配置WidgetLayout进行屏蔽。

**基础移动速度（站/蹲/趴）**：仅针对和平默认移动生效。该配置决定在对应不同状态下，其最大能达到的移动速度是多少。

**可行走地面角度（站/蹲/趴）**：仅针对和平默认移动生效。该配置决定在对应不同状态下，最大能爬多大角度的坡。

**最大步高（站/蹲/趴）**:仅针对和平默认移动生效。该配置决定在对应不同状态下，最大能跨越多大高度的台阶。

**是否启用跳跃**：是否要启用跳跃行为，但需要注意的是，该配置项不会屏蔽UI，如果需要屏蔽UI，还是需要配置WidgetLayout进行屏蔽。

**跳跃速度**：跳跃的速度是多少

**最大连跳次数**：最多允许起跳多少次。


## 相机配置

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/DUdIdimage.png)

**是否插值混合相机参数**：切换至该角色操作预设的相机参数时，是否进行插值

**插值速度**：插值相机参数的速度

**混合曲线**：若配置了混合曲线，则使用混合曲线进行插值，插值速度不会生效

**目标臂长**：相机摇臂的长度

**摇臂旋转**：相机摇臂的旋转值

**使用控制旋转**：相机是否使用控制旋转，若使用，则滑屏输入可以影响相机旋转，否则，不论怎么滑屏，相机不会跟随旋转

**旋转继承控制**：相机的旋转哪几个轴需要继承Pawn Rotation。仅当使用控制旋转为False时生效，这代表着，相机哪些轴的旋转需要使用来自角色的旋转。

**Socket偏移**：相机摇臂Socket位置的额外偏移（该值是一个叠加值，需要加上和平的默认基础值（0，25，0））

**目标偏移**：相机摇臂目标位置的额外偏移（该值是一个叠加值，需要加上和平的默认基础值（0，0，178））

**启用碰撞检测**：启用碰撞检测后，场景内物体的碰撞若配置了阻挡Camera通道，则相机被对应物体阻挡后，相机会自动拉近至碰撞点之前

**启用位置延迟**：摄像机是否开启位置延迟，若开启，跟随目标位置发生移动时，相机不会立刻跟随，而是会延迟一段时间后跟随。

**位置延迟速度**：启用位置延迟的情况下，该配置生效，代表位置延迟的跟随速度

**启用旋转延迟**：摄像机是否开启旋转延迟，若开启，滑屏输入进行旋转时，相机不会立刻跟随，而是会延迟一段时间后跟随。

**旋转延迟速度**：启用旋转延迟的情况下，该配置生效，代表旋转延迟的跟随速度

**投射模式**：透视/正交。相机的投射模式使用透视还是正交，正交模式下，场景里的物体渲染不会有透视效果。

**附加FOV偏移**：透视模式下，该操作预设的额外FOV（该值是一个叠加值，需要加上和平的默认基础值80）

**正交宽度**：正交模式下，相机视口的宽度

**正交近裁剪面**：正交模式下，相机的近裁剪面

**正交远裁剪面**：正交模式下，相机的远裁剪面

**启用摄像机透视**：是否启用摄像机遮挡透视效果。若启用，场景内物体如果遮挡了相机和玩家，且该物体的ActorTag配置了CameraTransparent，则此时玩家会处于透视效果的状态。

**相机透视颜色**：玩家处于透视效果状态时，透视的颜色是怎样的。

**摇臂X轴旋转限制**：摇臂X轴旋转的角度限制。

**摇臂Y轴旋转限制**：摇臂Y轴旋转的角度限制。

**摇臂Z轴旋转限制**：摇臂Z轴旋转的角度限制。

## 自定义移动/朝向规则

首先我们要理解底层由输入到最终速度的全管线流程——
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/rn1miimage.png)
**自定义移动**：如果需要自定义移动规则，则需要用到两个很重要的重载函数，CalcMoveInput_BP(RawInput)和CalcVelocity_BP(Context)，前者将移动输入处理成实际的加速度，后者将加速度结合当前速度，处理成当前最终的移动速度。而前面移动模式里选项的和平默认移动本质也相当于CalcVelocity_BP中一种自带的速度计算规则，即如果使用了和平默认移动，会根据自带的计算规则计算前一步产生的加速度得到最终速度，而自定义Flying和自定义Locomotion则默认没有实现，需要自己在函数中写。自定义Flying和自定义Locomotion又稍有区别，即自定义Flying不会受到重力的影响，而自定义Locomotion则会。

**自定义朝向**：若移动朝向模式，使用了自定义朝向模式，则需要在代码里调用接口来设置朝向。

```lua
-- TargetRotation 代表目标朝向，InterpSpeed代表插值速度，InterpSpeed可不传，不传的情况下则朝向设置没有插值效果，直接设置
-- TargetRotation FRotator
-- InterpSpeed FRotator
self:SetTargetRotation(TargetRotation, InterpSpeed)
```

下面我们以两个模板案例来讲解如何自定义移动逻辑。

### 一、飞行

实现效果简单描述：使用左摇杆进行移动，往前/后则朝相机方向移动（有俯仰角），往左/右则朝相机正交方向移动（有俯仰角），其次有额外按钮点击后可以在Z轴直上直下。

首先移动模式需要使用自定义**Flying模式**，其次我们实现CalcMoveInput_BP，将输入转化为加速度

```lua
-- 返回加速度方向
function BP_CharacterControl_Flying:CalcMoveInput_BP(RawInput)
    sandbox.LogNormal(string.format("[BP_CharacterControl_Flying:CalcMoveInput_BP] In -> RawInput.X:%s RawInput.Y:%s RawInput.Z: %s",
    tostring(RawInput.X), tostring(RawInput.Y), tostring(RawInput.Z)))

    local RightInput  = UGCMathUtility.MultiplyVector(self:GetOwnerControllerRightDir(false), RawInput.Y)
    local ForwardInput = UGCMathUtility.MultiplyVector(self:GetOwnerControllerForwardDir(false), RawInput.X)

    local MoveInput = UGCMathUtility.AddVector(RightInput, ForwardInput)

    if  RawInput.Z ~= 0.0 then
        MoveInput.Z = RawInput.Z
    end

    MoveInput = UGCMathUtility.Normal(MoveInput)

    sandbox.LogNormal(string.format("[BP_CharacterControl_Flying:CalcMoveInput_BP] Out -> RightInput:%s ForwardInput:%s MoveInput:%s",
        tostring(RightInput), tostring(ForwardInput), tostring(MoveInput)))
    return MoveInput
end
```

当输入的Z分量为0时，角色使用摇杆控制，最终的加速度方向使用输入分量的XY和Controller方向（相机方向）相乘得到；若输入的Z分量不为0，则说明玩家点击了直上直下的按钮，这是加速度只读取Z轴输入，不用摇杆输入。

其次我们实现CalcVelocity_BP，根据当前是否有加速度（即当前是否有玩家输入），如果没有玩家输入，则角色要逐渐减速至0，否则，则需要逐渐加速至最大值

```lua
function BP_CharacterControl_Flying:CalcVelocity_BP(Context)
    sandbox.LogNormal(string.format("[BP_CharacterControl_Flying:CalcVelocity_BP] In -> CurrentVelocity:%s IntentDirection:%s DeltaTime:%s Acceleration:%s MaxSpeed:%s",
        tostring(Context.CurrentVelocity), tostring(Context.IntentDirection), tostring(Context.DeltaTime), tostring(self.Acceleration), tostring(self.MaxSpeed)))

    local Result = Context.CurrentVelocity

    local IntentLen = UGCMathUtility.VSize(Context.IntentDirection)
    local DecelStep = Context.DeltaTime * self.Acceleration

    if IntentLen < 1e-6 then
        -- IntentDirection 为零：以 self.Acceleration 作为减速度，速度逐渐减小到 0（不反向）
        local CurLen = UGCMathUtility.VSize(Result)
        if CurLen < 1e-6 then
            Result = Context.CurrentVelocity
        else
            local NewLen = UGCMathUtility.FClamp(CurLen - DecelStep, 0.0, self.MaxSpeed)
            local CurDir = UGCMathUtility.Normal(Result)
            Result = UGCMathUtility.MultiplyVector(CurDir, NewLen)
        end
    else
        -- IntentDirection 不为零：沿该方向以 self.Acceleration 加速，逐渐逼近 MaxSpeed
        local IntentDir = UGCMathUtility.Normal(Context.IntentDirection)
        local IntentAccel = UGCMathUtility.MultiplyVector(IntentDir, DecelStep)
        Result = UGCMathUtility.AddVector(Result, IntentAccel)
        -- 限制当前速度在 IntentDir 方向上的投影不超过 MaxSpeed
        local ProjectLen = UGCMathUtility.DotVector(Result, IntentDir)
        if ProjectLen > self.MaxSpeed then
            local Over = UGCMathUtility.SubtractVector(Result, UGCMathUtility.MultiplyVector(IntentDir, ProjectLen))
            Result = UGCMathUtility.AddVector(Over, UGCMathUtility.MultiplyVector(IntentDir, self.MaxSpeed))
        end
    end

    Result = UGCMathUtility.ClampVectorSize(Result, 0.0, self.MaxSpeed)

    -- 飞行朝向规则
    -- 取 IntentDirection 的水平分量（XY）
    local IntentHoriz = UGCMathUtility.MakeVector(Context.IntentDirection.X, Context.IntentDirection.Y, 0.0)
    local HorizLen = UGCMathUtility.VSize(IntentHoriz)
    local TargetRotation
    if HorizLen >= 1e-6 then
        -- 水平分量不为零：目标朝向为 IntentDirection 本身（包含 Z 轴，俯仰角随上下输入变化）
        TargetRotation = UGCMathUtility.MakeRotFromX(Context.IntentDirection)
    else
        -- 水平分量为零（静止或纯上下移动）：保持 Yaw，俯仰角(Pitch)逐渐插值归零
        local CurrentForwardIgnoreZ = self:GetOwnerCharacterForwardDir(true)
        TargetRotation = UGCMathUtility.MakeRotFromX(CurrentForwardIgnoreZ)
    end
    self:SetTargetRotation(TargetRotation, self.InterpSpeed)

    sandbox.LogNormal(string.format("[BP_CharacterControl_Flying:CalcVelocity_BP] Out -> Result:%s TargetRotation:%s",
        tostring(Result), tostring(TargetRotation)))

    return Result
end
```

同时在这个函数里，我们还调用了SetTargetRotation处理了角色在移动过程中的朝向规则。

### 二、横版跳跃

实现效果简单描述：角色不会在Y轴产生运动，只会在X轴（左右）产生移动，拖动摇杆往左前进，拖动摇杆往右后退。

首先移动模式需要使用**和平默认移动**。这是因为在这种操作模式下，我们本质上也不需要修改和平原本的速度计算规则，只需要修改从输入到加速度的计算规则。我们实现CalcMoveInput_BP

```lua
function BP_CharacterControl_HorizontalJump:CalcMoveInput_BP(RawInput)
    local ForwardInput = UGCMathUtility.MultiplyVector(self.ProjectForwardDir, RawInput.Y)
    ForwardInput = UGCMathUtility.Normal(ForwardInput)

    -- 有 Y 轴输入时，将朝向设置为速度方向
    if math.abs(RawInput.Y) > 0.0 then
        local TargetRotation = UGCMathUtility.MakeRotFromX(ForwardInput)
        self:SetTargetRotation(TargetRotation)
    end

    return ForwardInput
end
```

就像这样，因为我们只使用了RawInput.Y，即摇杆的左右输入，并且返回的加速度也是在输入在固定方向上的乘积，所以最终产生的移动方向（根据加速度计算）也只会是该方向上。同时这个函数里也同样调用SetTargetRotation处理了朝向，其规则也很简单，如果有输入，就把朝向强行设置到和输入方向一致的那一边。

## 其余有用函数/事件

### 类函数

```lua
-- 获取到控制的角色
self:GetControlledCharacter()
--获取到控制器
self:GetOwnerController()
--获取到控制器的右方向，IgnoreZ返回的方向是否忽略Z轴
self:GetOwnerControllerRightDir(IgnoreZ)
--获取到控制器的前方向，IgnoreZ返回的方向是否忽略Z轴
self:GetOwnerControllerForwardDir(IgnoreZ)
--获取到角色的前方向，IgnoreZ返回的方向是否忽略Z轴
self:GetOwnerCharacterForwardDir(IgnoreZ)
--获取到角色的右方向，IgnoreZ返回的方向是否忽略Z轴
self:GetOwnerCharacterRightDir(IgnoreZ)
```

### 重载函数

```lua
OnApply_BP() 当角色操作预设生效时触发
OnUnApply_BP() 当角色操作预设失效时触发
```

### 外部生效/清空操作预设的接口

首先需要获取到Controller上的CharacterManager组件

```lua
function SkillTemplate_Glide:GetCharacterManager()
    local OwnerActor = self:GetOwnerActor()
    local OwnerController = OwnerActor:GetController()
    return OwnerController.BP_UGCCharacterManager
end
```

### 其次需要调用组件的几个类函数

```lua
-- 生效一个操作预设
CharacterManager:ApplyCharacterControl(CharacterControlClass)
-- 清空当前生效的操作预设
CharacterManager:UnapplyCharacterControl()
-- 获取当前生效的操作预设实例
CharacterManager:GetCurrentCharacterControl()
```

---

## 角色预设

> 文档路径: 进阶内容 > GamePlay系统 > 角色系统 > 角色预设

> 文档ID: 20497 | [官网原文](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=eucdmCJl)

> 新增: 2026-11-18 15:02:11

**涉及API/标识符:** `UGCPlayerControllerSystem.MountCharacterPreset`, `UGCPlayerControllerSystem.UnmountCharacterPreset`

# 角色预设
角色预设是可用于实现角色变身的系统——如果希望角色可以在游戏玩法过程中变为另外的模型，播放相应的动画；或是希望不同角色、职业具有不同的技能、初始属性差异，则都可以通过配置一个不同的角色预设来实现。并且角色预设还可以和不同的角色操作预设关联，从而实现不同的角色操作逻辑（俯视角、越肩、横板）等。

## 使用流程
1. 点击顶栏的 **角色编辑器** 进入编辑器
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/jAaBHimage.png)

2. 从模板创建 **角色预设**
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/SGftuimage.png)

3. 启用角色预设
通过变身Buff配置角色预设：
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/avC5Iimage.png)
通过API调用：
```
-- 启用
-- CharacterPreset 即对应前面创建的角色预设资产，Handle即代表返回的角色预设的创建句柄，用于失效时的传入参数
self.Handle = UGCPlayerControllerSystem.MountCharacterPreset(PlayerController, self.CharacterPreset)

-- 退出
-- 传入对应的创建句柄 可使得玩家的对应角色预设的变身效果失效
UGCPlayerControllerSystem.UnmountCharacterPreset(PlayerController, self.Handle)
```

## 可配置参数
### 优先级
当玩家已经在变身状态下**再次进行变身**时，只有当新预设**优先级更高**，才会立刻生效。否则只会入栈，等待当前预设结束才会按照从高到低顺序变为下一个预设。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/NC2aLimage.png)

常见操作的详细表现：
|操作|是否触发变身|
|-|-|
|添加新优先级 > 当前优先级|✅ 当前预设失效 → 新预设生效|
|添加新优先级 = 当前优先级|❌ 进入栈但不生效|
|添加新优先级 < 当前优先级|❌ 进入栈后排不生效|
|退出当前预设|✅ 当前预设失效 → 下一预设生效（栈不为空时）|
|退出后续预设|❌ 直接从栈中去除预设|
|重复退出同一个Handle|第一次返回 **true**，第二次返回 **false**|

使用实例：

玩家初始职业为 **预设A**，优先级较低且始终生效，并可以变身为**角色B**，优先级较高。同时Boss可以给玩家上一个Debuff，该Debuff可以使玩家变为**角色C**，优先级最高。
那么在进入游戏后，首先生效职业角色预设A，此时变身预设栈内没有任何其余效果，可以直接生效。然后战斗过程中，玩家变身为角色B，由于B的优先级比栈顶的A优先级高，则变身成功，覆盖成功，角色预设A入栈；然后继续战斗，玩家A中了Boss的Debuff，变为角色C，由于其优先级比B还高，所以B也入栈，但其优先级比A高，所以其入栈后，抢占A的位置成为次栈顶。而当Debuff结束后，如果B的变身效果还未结束，则此时会还原为B（B还在栈内），而如果此时B的变身效果结束（B不在栈内），则此时还原为A。

---

### 变身类型
支持修改变身目标的网格体与动画类型。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/kCjXximage.png)

目前支持三种变身类型：
- **Pawn**：主角。对应变身为主角骨骼的骨骼模型。
- **Static**：静态。对应变身为静态模型。
- **Preset**：预设。对应变身为对应非主角骨骼的骨骼模型。

---

### 模型
支持在预设里配置变身后的目标网格体与位置变换。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/CaLvoimage.png)
- **骨骼/静态网格**：配置需要变身成为的模型。
> 注意：Pawn下只能配置为匹配主角的骨骼网格体。Preset下可配置任意骨骼网格体。Static只下只能配置静态网格体。
- **网格相对变换**：即该变身的模型的生成位置、旋转、缩放相对Actor本身的位置、旋转、缩放的变换偏移值。

---

### 额外挂件模型
支持给变身后的模型在对应骨骼部位额外挂接新的模型，以组合不同的外观效果。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/5M7tCimage.png)
总体来说，这里的配置是一个数组，即可以添加多组不同的挂接模型，比如可以给手臂上挂一个铠甲的同时，还可以给后背挂一个披风。
- **Socket名**：进行挂接的骨骼挂点位置。
- **网格类型**：要挂接的网格类型。支持静态/骨骼两种。分别对应挂接不同类型的模型。
- **相对变换**：挂接的模型，基于Socket位置旋转的相对偏移。
> Socket名对应的骨骼Socket位置可参考Pawn骨骼树的结构:
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/TrFwjimage.png)


---

### 材质
支持在预设里配置变身后模型的覆盖材质效果，若不配置该选项，则默认使用模型的原始材质。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/7vV1uimage.png)

---

### 动画
在变身类型Pawn下支持配置动画列表，在变身类型Preset下支持配置动画蓝图（具体参考：`变身预设ABP使用`）。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/2Y4oVimage.png)

- **动画槽位**：即代表要替换什么动画状态的动画
- **动画**：代表要进行替换的动画资产。

---

### 碰撞类型
支持配置变身后碰撞相关信息，应该尽量将碰撞相关形状大小，调整至和模型相接近。目前支持两种类型的碰撞配置。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/gZrKQimage.png)
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/XeXt0image.png)

---

### 技能组 & 初始属性集
支持配置变身后生效的技能组，以及配置对应的初始属性。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/aiTY6image.png)

- **附带技能/Buff**：该角色拥有的全部初始技能/Buff。应用时将覆盖原始玩家角色的技能，取消应用时将还原。（比如，玩家角色有AB技能，变身有CDE三个技能，则变身后携带的技能是CDE，变身结束后又会变为AB）
- **属性修改列表**：该角色初始生效的属性修改器。其属性修改规则和属性修改系统的通用配置方式一致。

---

### 脚步声
支持配置启用变身后角色站蹲趴状态下移动的脚步声。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/zXQdmimage.png)

- **是否启用脚步**：若不启用，则角色在对应状态下移动，没有对应脚步声。
- **脚步声音效**：若不配置，则角色在对应状态下的脚步声使用原本的默认音效资源，否则，则被替换为对应配置的资产。
- **脚步声最大范围**：若不配置，则角色在对应状态下的脚步声范围维持默认值，否则，则被替换为对应配置的资产。

---

### 角色控制
每一个角色预设可以关联一个角色操作预设，而其关联的角色操作预设，将决定该角色如何移动、以及相应的镜头规则。具体可参考：`角色操作预设编辑器`

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/2Acjkimage.png)

---

## 锁定组件

> 文档路径: 进阶内容 > GamePlay系统 > 角色系统 > 锁定组件

> 文档ID: 20506 | [官网原文](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=cM24sjvw)

> 新增: 2026-11-23 19:10:48

**涉及API/标识符:** `UE.IsValid`, `UGCGame.SeekTargetGamePartComponent`, `UGCGameSystem.IsServer`

# 锁定组件

## 功能用途

用于实现动作游戏中常见的锁定功能。
![20261104-0700-03.0178387.gif](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/7KgCt20261104-0700-03.0178387.gif)

### 组件使用入口

在GamePart中添加锁定组件的模块。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/pBE5fimage.png)
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/YNmQzimage.png)

然后创建工程下的自定义索敌组件。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/p2bleimage.png)

创建好后，就代表工程下启用了索敌组件的全部功能，并可以打开对应组件编辑对应配置调整功能了。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/q9CCiimage.png)

## 功能说明 & 参数释义

### 一：选取

组件本身将维护一个目标列表，最终将锁定优先级最高的目标，且支持外部给组件传入一个手动目标，手动目标的优先级一定大于自动选取的优先级。

组件自身的选取规则将严格遵循选取——>过滤——>排序的步骤。

#### 选取器

组件将根据配置的选取器，选取一组Actor作为目标，比如默认提供的球形选取器。然后选取范围填2000，则代表以玩家周围20M的球形范围进行目标选取。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/LKDQHimage.png)
对象类型：选取的目标的对象类型。

#### 过滤器

可以配置一组过滤器。被选取的目标会依次对每一个过滤器都进行检测，只要有一个过滤器无法满足，该目标都将被过滤，无法成为最终的目标。

**朝向过滤器**：选取的目标的位置是否在角色朝向的一定夹角范围以内。如果满足配置的夹角需求则合法。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/5QIhMimage.png)

**可见性过滤器**：选取的目标是否对于玩家可见（根据位置进行射线检测），如果可见则合法。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/geYN2image.png)

**阵营过滤器**：选取的目标和玩家是否满足阵营关系的限制，如果满足的则合法
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/xalsIimage.png)

**类型过滤器**：选取的目标是否满足对应的对象类型，如果满足则合法
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/2agXGimage.png)

#### 排序器

可以配置一组排序器。最终将对选取到的所有目标，根据这组排序器计算权重分，用于计算最终的目标队列的优先级。

排序器的计算规则为最终得分（目标A） = 排序器1（A）* 排序器1基础分 + 排序器2（A）* 排序器2基础分。

**距离排序器**：排序器系数（A） =Clamp((目标A和玩家距离 - 最小距离) / (最大距离 - 最小距离), 0 , 1)
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/HBmM6image.png)

**朝向排序器**：排序器系数 （A）= （Dot(目标A位置 - 玩家位置，玩家朝向) + 1）/ 2
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/ZxwlMimage.png)

### 二：锁定

组件可以使得角色进入锁定状态。锁定状态下，玩家无法操作镜头，相机和角色朝向将始终面向锁定目标，且角色将根据目标进行靶向移动。

是否启用：若不启用，则不会使用锁定功能，只会在组件内部选取并维护一组目标。如果不使用则无任何效果，但可以在技能或是其他系统里，获取到组件并拿到该目标然后实现后续的对应效果（比如吸附，释放技能效果等）

锁定激活方式：手动激活/有目标自动激活。手动激活——需要代码里手动调API激活，才会进入锁定状态；有目标自动激活——如果组件内自动选取到了目标，且目标有效，则会直接进入锁定状态。

锁定UIIcon：进入锁定状态后，会在目标的锁定部位显示一个3DUI。显示的UIIcon资产会使用该配置。

锁定目标部位：进入锁定状态后，会取该骨骼部位用于计算相机朝向和位置。该配置项是一个数组。用于配置不同的锁定目标可以使用不同的锁定部位。同时锁定部位的配置支持子类匹配覆盖规则，以这里举例——testMelee是BP_UGC_GenericMobPawn_Base的子类，则如果没有testMelee的锁定部位配置时，默认用BP_UGC_GenericMobPawn_Base配置的锁定部位作为testMelee的锁定部位。如果配置testMelee的锁定部位规则（精确匹配），则还是以testMelee本身配置锁定部位为准。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/PSqgjimage.png)
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/flUfximage.png)
注视距离：相机最终注视的位置（即注视点），在玩家和目标二者之间，并且为了优化玩家和目标之间距离大小变化带来的锁定体验，我们会让注视距离（即注视点）随玩家和目标之间的距离变大而逐渐变小；注视距离系数：注视点 - 玩家位置 / 目标位置 - 玩家位置所算得的系数，该系数为0.5，则代表注视点在两者中间，该系数为0.25，则代表注视点位于玩家位置和目标位置连线上的四分之一点处。

最小注视距离系数：当目标位于最大锁定距离时，注视点将位于最小注视距离系数位置处。

最大注视距离系数：当目标位于最小锁定距离时，注视点将位于最大注视距离系数位置处。

相机缓动速度：当相机此时的朝向和位置，不满足锁定组件算出的目标位置和朝向时（比如切换了锁定目标，由非锁定进入了锁定），会以该速度逐渐缓动追到目标朝向和位置。该值越大，缓动速度越快。

最大锁定距离：目标在该距离限制以内才能被锁定。若锁定目标超过该距离限制，则会丢失。

最大锁定角度：目标在角度限制以内才能被锁定。若锁定目标超过该角度限制，则会丢失。

锁定状态过滤：如果目标处于以下状态，则会丢失锁定。

锁定丢失延迟：触发了锁定丢失时，会有一个延迟，不会立即触发（该值主要用于防止比如目标有时会在锁定与非锁定之间反复横跳的情况，比如疯狂在可见与不可见之间穿梭），但不建议该值过大，一般小于0.5即可，具体可根据项目情况调整，但过大一般来说手感较差。

自动切换CD：当目标队列中有目标的优先级高于此时的锁定目标时，会触发锁定目标的自动切换。该CD用于控制自动切换的频率。不建议该值过小，否则实际战斗中会发现锁定目标频繁切换，体验较差。

## 三种使用方式

### 一：软锁定

不启用锁定。但使用锁定组件的选取功能。即在战斗中，不会实际影响玩家的移动和镜头控制，但根据锁定组件选取出的目标，影响技能吸附以及施法的目标。

可以在技能里拿到锁定组件，并获取到当前的锁定目标，设置技能的选取目标，从而实现两者的联动使用。示例代码：
```lua
function testSkill2:GetSeekTargetComponent()
    local OwnerActor = self:GetOwnerActor()
    local SeekTargetCompClass = LoadClass("/Script/UGCGame.SeekTargetGamePartComponent")
    return OwnerActor:GetController():GetComponentByClass(SeekTargetCompClass)
end

function testSkill2:SetTarget()

    if not UGCGameSystem.IsServer() then
        return
    end

    print('设置目标')
    local SeekTargetComp = self:GetSeekTargetComponent()
    if not UE.IsValid(SeekTargetComp) then
        print('SetTarget 失败: SeekTargetComp 无效')
        return
    end
    local Target = SeekTargetComp:GetSeekTarget()
    print('锁定目标..' .. tostring(Target))
    if not UE.IsValid(Target) then
        print('SetTarget 失败: 未找到锁定目标(GetSeekTarget 返回空)')
        return
    end
    local Targets = {}
    table.insert(Targets, Target)
    self:SetSelectTargetActor(Targets)
    print('SetTarget 成功, 目标名称 = ' .. tostring(Target))
end
```

### 二：硬锁定、有目标自动锁定

启用硬锁定。然后锁定目标使用锁定组件自动选取出来的目标，这种即为进入战斗后，周围有目标就会自动进行锁定的设计。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/KhWeOimage.png)
使用该配置即可，但要注意调好选取规则，锁定规则等，否则容易手感不好。

### 三：硬锁定、手动锁定

启用硬锁定。然后锁定目标需要手动传入，并且锁定状态的开启也有玩家手动控制，这种一般需要制作一个锁定技能，在技能中选取目标并调用锁定组件的API来使用。
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/GfnlUimage.png)
锁定技能：
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/9m513image.png)
如代码示例，获取到组件，并且调接口传入手动目标，以及设置锁定状态的激活即可。

```lua
function testLock:GetSeekTargetComponent()
    local OwnerActor = self:GetOwnerActor()
    local SeekTargetCompClass = LoadClass("/Script/UGCGame.SeekTargetGamePartComponent")
    return OwnerActor:GetController():GetComponentByClass(SeekTargetCompClass)
end

function testLock:LockTarget()
    if not UGCGameSystem.IsServer() then
        return
    end
    if self.IsLock then
        local SeekTargetComp = self:GetSeekTargetComponent()
        if UE.IsValid(SeekTargetComp) then
            SeekTargetComp:ClearManualTarget()
            SeekTargetComp:DeactivateLock()
            self.IsLock = false
        end
    else
        local SeekTargetComp = self:GetSeekTargetComponent()
        if UE.IsValid(SeekTargetComp) then
            local TargetArrays = self:GetSelectTargetActor(EPESkillSelectTarget.E_PESKILL_PickerType_AllTarget)
            local Target = nil
            print('testLock:LockTarget() Set Target...........................')
            if TargetArrays and #TargetArrays > 0 then
                Target = TargetArrays[1]
                print('Target is Valid..........................')
            end
            if UE.IsValid(Target) then
                print("testLock:LockTarget() Target Name = " .. tostring(Target))
                SeekTargetComp:SetManualTarget(Target)
                SeekTargetComp:ActivateLock()
                self.IsLock = true
            end
        end
    end
end
```

## 扩展说明

允许玩家在锁定组件Lua里，扩展锁定组件的自定义选取/过滤/排序行为。

### 自定义选取

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/dQv2fimage.png)

选取器类型使用自定义后，即可在Lua里重载选取行为。

```lua
function BP_SeekTarget_PlayerComponent_Custom:CustomSelectTargets(SourceActor)
  	local SelectActors = {}
  	-- 这里写选取代码，往返回的列表里塞数据
	return SelectActors
end
```

### 自定义过滤

过滤器中使用自定义过滤，则会调用Lua里的自定义过滤函数进行过滤

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/Mx3SVimage.png)

```lua
function BP_SeekTarget_PlayerComponent_Custom:CustomFilterTarget(SourceActor, TargetActor)
  	-- 根据过滤规则，返回True或者False
	return true
end
```

### 自定义排序

排序器中使用自定义，则会调用Lua里重载的自定义排序函数返回权重分

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/aaibiimage.png)

```lua
function BP_SeekTarget_PlayerComponent_Custom:CustomCalcScore(SourceActor, TargetActor)
  	-- 根据排序规则返回权重分，但需要注意的是，返回的一定是需要归一化后的值
  	return 1.0
end
```

---

## 队伍与阵营

> 文档路径: 进阶内容 > GamePlay系统 > 角色系统 > 队伍与阵营

> 文档ID: 20095 | [官网原文](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=Q2VYiY6l)

> 更新: 2026-03-13 10:25:36

**涉及API/标识符:** `Camp`, `ChangePlayerTeamID`, `DA_GameModeGeneral`, `PlayerBornPointID`, `SetCampForActor`, `SetCampForTeam`, `UGCCampSystem`, `UGCCampSystem.SetCampForActor`, `UGCCampSystem.SetCampForTeam`, `UGCGameSystem.GetAllPlayerPawn`, `UGCGameSystem.GetUGCResourcesFullPath`, `UGCGenericCharacterSystem.SpawnGenericCharacter`, `UGCObjectUtility.LoadClass`, `UGCPawnAttrSystem.GetPlayerKeyInt64`, `UGCPawnAttrSystem.GetTeamID`, `UGCPlayerPawn`, `UGCTeamSystem`, `UGCTeamSystem.ChangePlayerTeamID`

# 队伍与阵营

## 队伍系统

和平精英内置了一套完整的队伍系统，玩法可以按需求设置匹配时的队伍构成，也允许对处于局内的玩家重新分队，同队伍的玩家头顶会显示带有队内编号的UI，大 [小地图](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=4faLXiTG) 上也会显示同队玩家的实时位置，如果 [启用了组队面板](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=CkjGBXLk) 还会显示同队玩家的状态。

![企业微信截图_17441867608036.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/l1lRW%E4%BC%81%E4%B8%9A%E5%BE%AE%E4%BF%A1%E6%88%AA%E5%9B%BE_17441867608036.png)

### 设置队伍

玩法可以设置匹配时的队伍数及每队人数，匹配系统将优先参考设置将满足人数条件的玩家拉入对局，具体设置可参考 [队伍设置](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=lv9ijB7m&autoJump=1.1+%E9%98%9F%E4%BC%8D%E8%AE%BE%E7%BD%AE) 部分内容。
> 和平大厅组队人数最多4人，如果匹配设置单队人数过多，会导致拉入对局的玩家队伍组成存在不稳定的情况

---

### 动态分队

所有进入对局的玩家都会拥有各自的队伍编号，即使玩家以单人进入对局，系统也会为其分配一个默认的队伍编号；如果涉及二次分队，例如非对称类型的玩法，则需要调用 [``ChangePlayerTeamID``](https://developer.gp.qq.com/api/#/searchContent/UGCTeamSystem?classDetailShow=true&path=class%2Fdetail%2F%E5%92%8C%E5%B9%B3%E5%85%A8%E5%B1%80%E6%8E%A5%E5%8F%A3%2F%E7%A4%BE%E4%BA%A4%E7%B3%BB%E7%BB%9F%2FUGCTeamSystem.json&isSelect=1&apiEnc=%5B%22%E7%B1%BB%22%5D&apiLabel=UGCTeamSystem&autoJump=ChangePlayerTeamID) 进行动态调整。

代码示例：

``` lua
local Pawns = UGCGameSystem.GetAllPlayerPawn()

if Pawns[1] then
	local PlayerKey = UGCPawnAttrSystem.GetPlayerKeyInt64(Pawns[1])
	UGCTeamSystem.ChangePlayerTeamID(PlayerKey, NewTeamID)
end
```

---

### 大厅组队与玩法队伍

和平大厅的组队与玩法队伍系统是两套独立的队伍关系，队伍系统中的分队是临时性的队伍关系，当该对局结束时即结束队伍关系；和平大厅的队伍关系仅作为匹配成局时的分队参考，不影响玩法内的重新分队，且分队后也不影响和平大厅的队伍组成关系，即从玩法返回大厅时队伍关系仍然保留。

> [二次匹配](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=LvdxQwxp) 功能扩展了大厅队伍关系的能力，支持加入大厅队伍和同进同出子模式

![613b8712bfa4d139ca688a2280aa54ba.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/7yjVw613b8712bfa4d139ca688a2280aa54ba.png)

<br>

## 阵营系统

队伍系统虽然满足了组队需求，但是分配机制和角色定位较为固定，不同队伍之间固定为敌对关系，缺乏竞技对抗的深度，为此额外构建了阵营系统。

新的阵营系统提供了更灵活的敌对关系配置，同时配合新的 [怪物系统](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=JKHitxoV) 同步支持怪物的阵营分配，开发者仅需通过蓝图参数设置即可实现阵营的分配，也支持通过 [UGCCampSystem](https://developer.gp.qq.com/api/#/searchContent/UGCCampSystem?classDetailShow=true&path=class%2Fdetail%2F%E5%92%8C%E5%B9%B3%E5%85%A8%E5%B1%80%E6%8E%A5%E5%8F%A3%2F%E7%A4%BE%E4%BA%A4%E7%B3%BB%E7%BB%9F%2FUGCCampSystem.json&isSelect=1&apiEnc=%5B%22%E7%B1%BB%22%5D&apiLabel=UGCCampSystem) 提供的接口动态调整阵营。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/J8Lx3image.png)

---

### 阵营关系配置

工程已有一套默认的阵营配置表，该表入口位于 ``玩法通用设置``，在编辑器菜单栏点击【玩法通用设置】按钮,或在 ``Asset/Data`` 目录下找到通用配置数据资产蓝图 ``DA_GameModeGeneral``。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/UkHGaimage.png)
![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/Nt4mCimage.png)

> 如果数据资产蓝图被误删除，可通过点击【玩法通用设置】按钮重新生成该蓝图

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/AOJ4vimage.png)

双击打开 ``DA_GameModeGeneral``，在 ``Camp`` 属性项中添加需要配置的阵营信息。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/pyXnximage.png)

各阵营之间必须存在明确的对立/共存关系，例如：当阵营1与阵营2设置为中立关系，阵营2与阵营3设置为敌对关系时，阵营1与阵营3的关系仍需独立设置，因此必须确保每个阵营之间的关系（中立/敌对/结盟）都被明确配置，以保证游戏逻辑的正确性和可预测性。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/6e8f0image.png)

|属性名|属性说明|
|-|-|
|阵营设置|Camp ID：阵营的唯一ID<br>Camp Name：阵营的名称|
|阵营出生方式配置|支持按阵营设置出生点的逻辑，数组结构为 ``阵营id + 出生配置``的形式，其中0为占位阵营无法变更设置<br>- 阵营出生方式：指定出生点或者指定位置坐标<br>- 指定PlayerStartID：当 ``阵营出生方式``选为“指定PlayerStartID”时有效，对应 [``PlayerBornPointID``](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=a1flPIuv&autoJump=%E9%85%8D%E7%BD%AE%E5%87%BA%E7%94%9F%E8%A7%84%E5%88%99)<br>- 当有多个PlayerStartID时是否随机选择：当 ``阵营出生方式``选为“指定PlayerStartID”时有效，如果关卡中放置了多个出生点，则会从这些出生点里随机选择一个<br>- 指定世界坐标：当 ``阵营出生方式``选为“指定世界坐标”时有效，填写具体的坐标值|
|阵营关系|Camp A/B ID：建立关系的阵营ID<br>Releation：具体阵营关系<br>- Same：同阵营（友方）<br>- Enemy：敌人<br>- Neutral：中立|
|默认阵营关系|所有配置的阵营，若未指定阵营关系，将使用此默认关系|
|不同队伍属于不同阵营|针对玩家角色的选项，如果勾选，则优先按队伍ID设置阵营，确保每个玩家都有初始阵营，但不保证阵营ID值一定等于队伍ID；否则，阵营ID默认全为1|

> 阵营ID相同默认为同阵营关系

---

### 设置怪物阵营

当怪物未主动配置阵营时，系统默认将其阵营ID设为0；如需调整怪物阵营，在怪物蓝图中，搜索“General Camp”，将 ``General Camp ID`` 属性设置为目标阵营ID，该怪物生成后将被分配在对应的阵营下。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/IwZvuimage.png)

如果使用了 [怪物刷新器](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=5HITc-Cv) 生成怪物，会以 [怪物组表](https://developer.gp.qq.com/oasiswikiweb/#/index?path_hash=5HITc-Cv&autoJump=%E6%80%AA%E7%89%A9%E7%BB%84%E8%A1%A8) 里配置的阵营ID为准。

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/COOJbimage.png)

---

### 设置角色阵营

玩家角色阵营取决于 ``不同队伍属于不同阵营`` 的属性设置，若未勾选，系统默认将其阵营ID设为1；否则，将玩家队伍ID同步到阵营ID。

> ``UGCPlayerPawn`` 蓝图的 ``General Camp ID`` 属性设置无效

![image.png](https://cgugc-video-test-1258633575.cos.ap-shanghai.myqcloud.com/wiki_picture/dslerimage.png)

---

### 动态修改阵营

**玩家阵营**

如果希望在玩法进程中动态修改玩家的阵营，可以调用 [`SetCampForTeam`](https://developer.gp.qq.com/api/#/searchContent/UGCCampSystem?classDetailShow=true&path=class%2Fdetail%2F%E5%92%8C%E5%B9%B3%E5%85%A8%E5%B1%80%E6%8E%A5%E5%8F%A3%2F%E7%A4%BE%E4%BA%A4%E7%B3%BB%E7%BB%9F%2FUGCCampSystem.json&isSelect=1&apiEnc=%5B%22%E7%B1%BB%22%5D&apiLabel=UGCCampSystem&autoJump=SetCampForTeam) 进行修改，需要注意的是单个玩家无法单独设置阵营，仅能通过队伍所属阵营间接修改玩家阵营。

代码示例：

``` lua
local TargetCampID = 3
local PlayerTeamID = UGCPawnAttrSystem.GetTeamID(PlayerPawn)
UGCCampSystem.SetCampForTeam(PlayerTeamID, TargetCampID)
```

<br>

**怪物阵营**

如果希望在玩法进程中动态修改怪物的阵营，可以调用 [`SetCampForActor`](https://developer.gp.qq.com/api/#/searchContent/UGCCampSystem?classDetailShow=true&path=class%2Fdetail%2F%E5%92%8C%E5%B9%B3%E5%85%A8%E5%B1%80%E6%8E%A5%E5%8F%A3%2F%E7%A4%BE%E4%BA%A4%E7%B3%BB%E7%BB%9F%2FUGCCampSystem.json&isSelect=1&apiEnc=%5B%22%E7%B1%BB%22%5D&apiLabel=UGCCampSystem&autoJump=SetCampForActor) 进行修改。

代码示例：

``` lua
local TargetCampID = 3
local ClassPath = UGCObjectUtility.LoadClass(UGCGameSystem.GetUGCResourcesFullPath('Asset/Blueprint/Prefabs/Monsters/Boss.Boss_C'))
local BossActor = UGCGenericCharacterSystem.SpawnGenericCharacter(self, ClassPath, { X = 20460.0, Y = 29410.0, Z = 200 }, { Roll = 0, Pitch = 0, Yaw = 0 }, { X = 1, Y = 1, Z = 1 })

if BossActor then
		UGCCampSystem.SetCampForActor(BossActor, TargetCampID)
end
```

<br>

## API参考

|函数库/类名|函数类型|函数功能范围|
|-|-|-|
|[UGCTeamSystem](https://developer.gp.qq.com/api/#/searchContent/UGCTeamSystem?classDetailShow=true&path=class%2Fdetail%2F%E5%92%8C%E5%B9%B3%E5%85%A8%E5%B1%80%E6%8E%A5%E5%8F%A3%2F%E7%A4%BE%E4%BA%A4%E7%B3%BB%E7%BB%9F%2FUGCTeamSystem.json&isSelect=1&apiEnc=%5B%22%E7%B1%BB%22%5D&apiLabel=UGCTeamSystem)|静态函数|动态设置、获取玩家队伍ID，查询队友、队长等|
|[UGCCampSystem](https://developer.gp.qq.com/api/#/searchContent/UGCCampSystem?classDetailShow=true&path=class%2Fdetail%2F%E5%92%8C%E5%B9%B3%E5%85%A8%E5%B1%80%E6%8E%A5%E5%8F%A3%2F%E7%A4%BE%E4%BA%A4%E7%B3%BB%E7%BB%9F%2FUGCCampSystem.json&isSelect=1&apiEnc=%5B%22%E7%B1%BB%22%5D&apiLabel=UGCCampSystem)|静态函数|动态修改、获取阵营关系|

---
