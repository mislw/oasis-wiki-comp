# 全量组件速查（fallback 用）

>⚠️ **仅当标签 grep 未命中时浏览此表定位 atom_id，再按 atom_id 搜对应 catalog 获取完整参数。禁止用此表替代标签搜索流程。**

### Event（30）

| atom_id | 一句话用途 |
|---------|-----------|
| EVT_VICTIM_DAMAGE | 自身受到伤害时触发 |
| EVT_CAUSER_DAMAGE | 自身造成伤害时触发 |
| EVT_ACCUMULATED_RECEIVED_DAMAGE | 累计受伤达阈值触发 |
| EVT_ACCUMULATED_CAUSED_DAMAGE | 累计造伤达阈值触发 |
| EVT_ON_KILLED | 击杀目标时触发 |
| EVT_BE_KILLED | 自身被击杀时触发 |
| EVT_ASSIST | 助攻时触发 |
| EVT_WEAPON_HIT | 武器命中目标时触发 |
| EVT_WEAPON_FIRE | 武器开火时触发 |
| EVT_WEAPON_STOP_FIRE | 武器停火时触发 |
| EVT_WEAPON_RELOAD | 武器换弹时触发 |
| EVT_WEAPON_SCOPE | 武器开镜/关镜时触发 |
| EVT_WEAPON_SWITCH | 武器切换时触发 |
| EVT_VICTIM_RECOVER | 自身被治疗时触发 |
| EVT_CAUSER_RECOVER | 自身治疗他人时触发 |
| EVT_ATTRIBUTE | 指定属性变化时触发 |
| EVT_STATE_CHANGE | 角色状态Tag变化时触发 |
| EVT_JUMP | 跳跃达指定次数时触发 |
| EVT_CHARACTER_ON_LANDED | 角色落地时触发 |
| EVT_SKILL | 技能状态变化时触发 |
| EVT_SEQUENCE_END | Sequence播放结束时触发 |
| EVT_STATE_JUMP | 技能状态跳转时触发 |
| EVT_INPUT | 按键/摇杆输入时触发 |
| EVT_TIMER | 按间隔周期触发 |
| EVT_DELAY | 延迟指定时间触发一次 |
| EVT_HIT_ACTOR | Actor物理碰撞时触发 |
| EVT_PROJECTILE_LAUNCH | 抛体发射时触发 |
| EVT_GMP | GMP消息总线事件触发 |
| EVT_BACKPACK_OPERATE | 背包物品增删使用时触发 |

### Condition（14）

| atom_id | 一句话用途 |
|---------|-----------|
| COND_ATTR_PERCENT | 属性百分比是否满足阈值 |
| COND_PROBABILITY | 按概率随机通过 |
| COND_ACTOR_HAS_STATE | 角色是否拥有指定状态Tag |
| COND_IN_TEAM | 队伍存活人数判断 |
| COND_PERSON_PERSPECTIVE | 当前是否为指定人称视角 |
| COND_INPUT | 当前输入状态（按下/抬起/长按） |
| COND_DIRECTION | 角色朝向是否在指定角度范围 |
| COND_EVENT_COUNTER | 事件触发次数达阈值 |
| COND_EVENT_TIME_INTERVAL | 事件间隔时间满足条件 |
| COND_VALID_TARGETS | 变量池中是否有合法目标 |
| COND_VALID_TRANSFORM | 变量池中是否有合法位置 |
| COND_CUSTOM | Lua自定义条件(返回bool) |
| COND_BACKPACK_ITEM | 背包物品数量判断 |

### Task（51）

| atom_id | 一句话用途 |
|---------|-----------|
| TASK_TAKE_DAMAGE | 对选中目标造成伤害 |
| TASK_MELEE_ATTACK | 近战攻击盒检测命中 |
| TASK_LAUNCH_PROJECTILE | 发射飞行抛体 |
| TASK_PROJECTILE_MODIFIER | 修改已发射抛体行为 |
| TASK_ADD_BUFF | 给目标添加Buff |
| TASK_REMOVE_BUFF | 移除目标Buff |
| TASK_MODIFY_ATTRIBUTE | 永久修改属性值 |
| TASK_MODIFY_TEMPORARY_ATTR | 临时修改属性(到期恢复) |
| TASK_SELECT_TARGETS | 按形状和阵营圈选目标 |
| TASK_SELECT_DIRECTION | 获取释放方向 |
| TASK_SELECT_TRANSFORM | 获取地面选点位置 |
| TASK_TRACE_TARGET | 持续追踪目标位置 |
| TASK_SPAWN_ACTOR | 生成Actor |
| TASK_SPAWN_PARTICLE | 生成粒子特效 |
| TASK_SPAWN_MONSTER | 召唤怪物 |
| TASK_SPAWN_MAGIC_FIELD | 生成法术场(区域持续效果) |
| TASK_TELEPORT | 瞬移到目标位置 |
| TASK_SPRINT | 定向冲刺移动 |
| TASK_ADD_IMPULSE | 击退/击飞目标 |
| TASK_PULL | 拉拽目标到自身 |
| TASK_CURVE_ROOTMOTION_MOVE | 曲线RootMotion位移 |
| TASK_PLAY_SHARING_ANIM | 播放共享动画 |
| TASK_CAMERA | 控制相机FOV/偏移 |
| TASK_CAMERA_SHAKE | 相机震动 |
| TASK_PLAY_SOUND | 播放音效 |
| TASK_SCREEN_PARTICLE | 全屏后处理粒子特效 |
| TASK_SHOW_UI | 显示自定义Widget |
| TASK_PROGRESS_UI | 显示进度条 |
| TASK_SHOW_TIPS | 飘字提示 |
| TASK_SHOW_CANCEL_BTN | 显示取消按钮 |
| TASK_CAST_SKILL | 触发释放另一个技能 |
| TASK_STATE_BRANCH | 条件跳转State |
| TASK_CHARGE | 按住期间蓄力累加数值 |
| TASK_INPUT_BUFFER | 输入缓冲窗口(连招) |
| TASK_DYNAMIC_STATE_CHANGE | 运行时改角色状态标签 |
| TASK_CONSUME | 消耗物品/货币/能量 |
| TASK_CHARGE_CD_ENERGY | 给充能型CD充能 |
| TASK_LUA | 通用Lua回调(激活/停用/周期) |
| TASK_CUSTOM_LUA | 自定义LuaTask(支持RPC) |
| TASK_AUTO_AIM | 辅助瞄准 |
| TASK_SWITCH_NONE_WEAPON | 切换空手/收起武器 |
| TASK_SWITCH_PERSON_PERSPECTIVE | 切换人称视角 |
| TASK_SWITCH_POSE | 切换站/蹲/趴姿态 |
| TASK_WEAPON_ATTR_MODIFY | 修改武器属性 |
| TASK_ATTACH_ACTOR | 将Actor附加到插槽 |
| TASK_RECOVER_HEALTH | 恢复生命值 |
| TASK_ON_NEXT_HEALTH | 等待下次血量变化触发 |
| TASK_OVERWRITE_SKILL_UI | 动态覆盖技能图标/名称 |
| TASK_BACKPACK_OPERATE | 背包物品增删使用操作 |
| TASK_UGC_MOBILE_PLAY_SOUND | UGC移动端独立音效播放 |

### Picker & Filter（18）

| atom_id | 一句话用途 |
|---------|-----------|
| PICKER_TARGET_SPHERE | 球形范围圈选目标 |
| PICKER_TARGET_FAN | 扇形范围圈选目标 |
| PICKER_TARGET_RECTANGLE | 矩形范围圈选目标 |
| PICKER_TARGET_AIM | 射线检测选取单目标 |
| PICKER_TARGET_RIGHT_JOYSTICK | 右摇杆方向选取目标 |
| PICKER_DIR_JOYSTICK | 摇杆输入获取方向 |
| PICKER_DIR_RECTANGLE | 矩形区域内获取方向 |
| PICKER_DIR_RIGHT_JOYSTICK | 右摇杆获取方向 |
| PICKER_DIR_SPLINE | 抛物线投掷方向选取 |
| PICKER_TRANS_POINT | 地面点选位置 |
| PICKER_TRANS_MULT_RING | 多点随机环形选取位置 |
| PICKER_TRANS_RIGHT_JOYSTICK | 右摇杆控制选取位置 |
| FILTER_ACTOR_CLASS | 按Actor类型过滤 |
| FILTER_CAMP | 按阵营关系过滤 |
| FILTER_ENTITY_TYPE | 按实体类型Tag过滤 |
| FILTER_BIND_FUNCTION | Lua自定义过滤逻辑 |
| FILTER_NOT_TEAMMATE | 排除队友 |
| FILTER_ACTOR_HAS_STATE | 按状态Tag过滤 |

### MagicField（6）

| atom_id | 一句话用途 |
|---------|-----------|
| MF_ACTOR_BASE | 法术场Actor(区域检测+执行Action) |
| MF_ACTION_BASE | 法术场Action基类 |
| MF_ACTION_ACTIVATE_SKILL | 进入区域时给目标释放技能 |
| MF_ACTION_ADD_BUFF | 进入区域时给目标加Buff |
| MF_ACTION_REMOVE_BUFF | 进入区域时移除目标Buff |
| MF_ACTION_LUA | 进入/离开区域时调Lua |
