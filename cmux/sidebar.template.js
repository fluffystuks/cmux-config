// Custom cmux left sidebar: Vintage California Wooden Cabinet / Surf-Shack Shelf style.
// Template rendered by ~/.config/cmux/update-limits.py into ~/.config/cmux/sidebars/limits-workspaces.js (hot-reloaded by cmux).

const HOME_DIR = __HOME_DIR__;
const PROJECTS = __PROJECTS_JSON__;
const LIMITS = __LIMITS_JSON__;
const GIT_INFO = __GIT_INFO_JSON__;

// Warm aged brass / terracotta / ochre / sage / patina gradient
const COLOR_STOPS = [
  [0,   [209, 102, 84]],   // #D16654 aged terracotta
  [25,  [217, 136, 95]],   // #D9885F warm clay
  [50,  [212, 165, 90]],   // #D4A55A antique brass / ochre
  [75,  [138, 166, 114]],  // #8AA672 eucalyptus sage
  [100, [98,  163, 154]],  // #62A39A sea patina
];

function pctColor(rem) {
  if (rem === null || rem === undefined) return "#7E7062";
  const v = Math.max(0, Math.min(100, Number(rem)));
  for (let i = 0; i < COLOR_STOPS.length - 1; i++) {
    const [p0, c0] = COLOR_STOPS[i];
    const [p1, c1] = COLOR_STOPS[i + 1];
    if (v >= p0 && v <= p1) {
      const t = (v - p0) / (p1 - p0);
      const r = Math.round(c0[0] + (c1[0] - c0[0]) * t);
      const g = Math.round(c0[1] + (c1[1] - c0[1]) * t);
      const b = Math.round(c0[2] + (c1[2] - c0[2]) * t);
      const hex = (n) => n.toString(16).padStart(2, "0");
      return `#${hex(r)}${hex(g)}${hex(b)}`;
    }
  }
  return "#62A39A";
}

const RENDERED_AT_EPOCH = Math.floor(Date.now() / 1000);

function fmtReset(resetEpoch, nowEpoch, rem) {
  if (!resetEpoch || !nowEpoch) {
    return rem === 100 ? "полный" : "—";
  }
  const diff = Math.floor(resetEpoch - nowEpoch);
  if (diff <= 0) return "сброшен";
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const mins = Math.floor((diff % 3600) / 60);
  if (days > 0) return `${days}д ${hours}ч`;
  if (hours > 0) return `${hours}ч ${mins}м`;
  return `${Math.max(1, mins)}м`;
}

function fmtResetShort(resetEpoch, nowEpoch, rem) {
  if (!resetEpoch || !nowEpoch) {
    return rem === 100 ? "✓" : "";
  }
  const diff = Math.floor(resetEpoch - nowEpoch);
  if (diff <= 0) return "0с";
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const mins = Math.floor((diff % 3600) / 60);
  if (days > 0) return `${days}д${hours}ч`;
  if (hours > 0) return `${hours}ч${mins}м`;
  return `${Math.max(1, mins)}м`;
}

function staleLabel(group) {
  if (!group?.stale) return "";
  return group.updatedLabel ? `кэш ${group.updatedLabel}` : "кэш";
}

// Wooden shelf plank edge (top bevel or bottom shelf board)
function woodBevel(color, height = 1) {
  return Rectangle()
    .fill(color)
    .frame({ maxWidth: "infinity", height });
}

const BAR_WIDTH = 176;

function compactLimitHalf(label, bucket, width, opts = {}) {
  const rem = bucket?.rem;
  const reset = bucket?.reset;
  const pctText = rem !== null && rem !== undefined ? `${rem}%` : "—";
  const frac = rem !== null && rem !== undefined ? Math.max(0, Math.min(1, rem / 100)) : 0;
  const col = pctColor(rem);
  const fillW = Math.max(frac > 0 ? 3 : 0, Math.round(width * frac));

  const headerItems = [];
  if (opts.icon) {
    headerItems.push(
      Image(opts.icon)
        .font(8.5)
        .weight("bold")
        .color(opts.iconColor || "#D9885F")
        .fixedSize("horizontal")
    );
  }
  headerItems.push(
    Text(label).font(8.5).monospaced().color("#9E8E7C").lineLimit(1).fixedSize("horizontal"),
    Text(pctText).font(9).bold().monospaced().color(col).lineLimit(1).fixedSize("horizontal")
  );
  if (opts.tag) {
    headerItems.push(
      Text(opts.tag)
        .font(8.5)
        .weight("semibold")
        .color(opts.iconColor || "#D9885F")
        .lineLimit(1)
        .fixedSize("horizontal")
    );
  }
  if (opts.showReset) {
    headerItems.push(
      Spacer(),
      Text(fmtResetShort(reset, RENDERED_AT_EPOCH, rem))
        .font(8.5)
        .monospaced()
        .color("#9E8E7C")
        .lineLimit(1)
        .fixedSize("horizontal")
    );
  }

  return VStack({ alignment: "leading", spacing: 2.5 }, [
    HStack({ spacing: 3 }, headerItems),
    ZStack({ alignment: "leading" }, [
      RoundedRectangle({ width, height: 3.5, cornerRadius: 1.5 }).fill("#17120E"),
      RoundedRectangle({ width: fillW, height: 3.5, cornerRadius: 1.5 }).fill(col),
    ]),
  ]);
}

function limitRow(label, bucket) {
  const rem = bucket?.rem;
  const reset = bucket?.reset;
  const pctText = rem !== null && rem !== undefined ? `${rem}%` : "—";
  const frac = rem !== null && rem !== undefined ? Math.max(0, Math.min(1, rem / 100)) : 0;
  const col = pctColor(rem);
  const fillW = Math.max(frac > 0 ? 4 : 0, Math.round(BAR_WIDTH * frac));

  return VStack({ alignment: "leading", spacing: 3 }, [
    HStack({ spacing: 4 }, [
      Text(label).font(9.5).monospaced().color("#9E8E7C").lineLimit(1).fixedSize("horizontal"),
      Text(pctText).font(10).bold().monospaced().color(col).lineLimit(1).fixedSize("horizontal"),
      Spacer(),
      Text(`↻ ${fmtReset(reset, RENDERED_AT_EPOCH, rem)}`)
        .font(9)
        .monospaced()
        .color("#9E8E7C")
        .lineLimit(1)
        .fixedSize("horizontal"),
    ]),
    ZStack({ alignment: "leading" }, [
      RoundedRectangle({ width: BAR_WIDTH, height: 4, cornerRadius: 1.5 }).fill("#17120E"),
      RoundedRectangle({ width: fillW, height: 4, cornerRadius: 1.5 }).fill(col),
    ]),
  ]);
}

function limitsCard() {
  const profiles = [
    { label: "codex w1", account: LIMITS.codexWork },
    { label: "codex w2", account: LIMITS.codexWork2 },
    { label: "codex h", account: LIMITS.codexPersonal },
  ];
  const [profileIndex, setProfileIndex] = signal(0);
  const allStale = Boolean(profiles.every(({ account }) => account?.stale ?? true) && LIMITS.agy?.stale && LIMITS.agyClaude?.stale);
  const headerUpdated = LIMITS.updatedLabel
    ? `${allStale ? "кэш" : "обн."} ${LIMITS.updatedLabel}`
    : "";
  const agyStale = staleLabel(LIMITS.agy) || staleLabel(LIMITS.agyClaude);

  return VStack({ alignment: "leading", spacing: 0 }, [
    woodBevel("#6E574255", 1),
    VStack({ alignment: "leading", spacing: 7 }, [
      HStack({ spacing: 5 }, [
        Text("лимиты").font(9.5).bold().monospaced().color("#C9B396").lineLimit(1).fixedSize("horizontal"),
        Spacer(),
        Text(headerUpdated)
          .font(8.5)
          .monospaced()
          .color(allStale ? "#D4A55A" : "#9E8E7C")
          .lineLimit(1)
          .fixedSize("horizontal"),
        Image("arrow.clockwise")
          .font(11).bold().color("#D4A55A")
          .frame({ width: 22, height: 22 })
          .hoverBackground("#54402F").cornerRadius(4)
          .help("Обновить лимиты")
          .cursor("pointer")
          .onTap(() => cmux("workspace.create", {
            cwd: HOME_DIR,
            focus: 0,
            title: "Обновление лимитов",
            initial_input: '/bin/launchctl kickstart "gui/$(id -u)/com.user.cmux-limits"; cmux workspace close --force --workspace "${CMUX_WORKSPACE_ID:?}"\r',
          })),
      ]),
      ForEach({ items: () => [String(profileIndex())] }, (_, key) => {
        const { label, account } = profiles[Number(key)];
        const nextIndex = (Number(key) + 1) % profiles.length;
        return VStack({ alignment: "leading", spacing: 4 }, [
          HStack({ spacing: 5 }, [
            Image("camera.aperture").font(10.5).color("#62A39A").fixedSize("horizontal"),
            Text(label).font(11).bold().color("#EFE5D6").lineLimit(1).fixedSize("horizontal"),
            Spacer(),
            Text(staleLabel(account))
              .font(8.5)
              .monospaced()
              .color("#D4A55A")
              .lineLimit(1)
              .fixedSize("horizontal"),
            Image("chevron.right")
              .font(11).bold().color("#D4A55A")
              .paddingHorizontal(7).paddingVertical(3)
              .hoverBackground("#54402F").cornerRadius(4)
              .help(`Показать ${profiles[nextIndex].label}`)
              .cursor("pointer")
              .onTap(() => setProfileIndex(nextIndex)),
          ]),
          limitRow("5ч ", account?.h5),
          limitRow("нед", account?.weekly),
        ]);
      }),
      woodBevel("#3E3126", 1),
      VStack({ alignment: "leading", spacing: 4 }, [
        HStack({ spacing: 5 }, [
          Image("sparkle").font(10.5).color("#D4A55A").fixedSize("horizontal"),
          Text("agy · gemini").font(11).bold().color("#EFE5D6").lineLimit(1).fixedSize("horizontal"),
          Spacer(),
          Text(agyStale)
            .font(8.5)
            .monospaced()
            .color("#D4A55A")
            .lineLimit(1)
            .fixedSize("horizontal"),
        ]),
        limitRow("5ч ", LIMITS.agy?.h5),
        limitRow("нед", LIMITS.agy?.weekly),
        HStack({ spacing: 6 }, [
          compactLimitHalf("5ч", LIMITS.agyClaude?.h5, 102, {
            icon: "staroflife.fill",
            iconColor: "#D9885F",
            tag: "claude",
          }),
          compactLimitHalf("нед", LIMITS.agyClaude?.weekly, 68, {
            showReset: true,
          }),
        ]),
      ]),
    ])
      .paddingVertical(9)
      .paddingHorizontal(10),
    // Bottom wooden shelf plank supporting the upper cabinet section
    woodBevel("#5C4633", 2.5),
    woodBevel("#130F0C", 1),
  ])
    .background("#241D17EE")
    .cornerRadius(6)
    .borderColor("#4A3A2C88")
    .borderWidth(1);
}

function shortDir(dir) {
  if (!dir) return "";
  if (HOME_DIR && (dir === HOME_DIR || dir.startsWith(HOME_DIR + "/"))) {
    return "~" + dir.slice(HOME_DIR.length);
  }
  return dir.replace(/^\/Users\/[^/]+/, "~");
}

function lookupCommit(dir) {
  const key = shortDir(dir).toLowerCase();
  if (!key) return null;
  if (GIT_INFO[key]) return GIT_INFO[key];
  let bestKey = "";
  for (const k of Object.keys(GIT_INFO)) {
    if (key.startsWith(k + "/") && k.length > bestKey.length) {
      bestKey = k;
    }
  }
  return bestKey ? GIT_INFO[bestKey] : null;
}

function matchProject(w) {
  const d = shortDir(w?.directory).toLowerCase();
  const t = (w?.title || "").toLowerCase();
  for (let i = 0; i < PROJECTS.length; i++) {
    const p = PROJECTS[i];
    const pDir = (p.shortCwd || "").toLowerCase();
    const pName = (p.name || "").toLowerCase();
    if ((pDir && (d === pDir || d.startsWith(pDir + "/"))) || (pName && t === pName)) {
      return { project: p, rank: i + 1 };
    }
  }
  return null;
}

function eduRank(w) {
  const m = matchProject(w);
  return m && m.project.isEducation ? m.rank : 0;
}

function wsIcon(w) {
  const m = matchProject(w);
  if (m && m.project.icon) {
    return { name: m.project.icon, color: m.project.color || "#C8B69E" };
  }
  return { name: "terminal.fill", color: "#C8B69E" };
}

function agentBadge(w) {
  const agents = w?.agents ?? [];
  if (agents.some((a) => a.status === "needs_input") || w?.status === "needs-attention") {
    return { text: "⚡ ждёт", color: "#E6BC73", bg: "#D4A55A24" };
  }
  if (agents.some((a) => a.status === "working") || w?.status === "working") {
    return { text: "● думает", color: "#A5BF8E", bg: "#8AA67224" };
  }
  if (agents.some((a) => a.status === "idle")) {
    return { text: "✓ готов", color: "#7EC2B8", bg: "#62A39A22" };
  }
  return { text: "", color: "clear", bg: "clear" };
}

function cardSubnote(ws) {
  if (!ws) return null;
  if ((ws.unread ?? 0) > 0 && ws.latestMessage) {
    return { text: ws.latestMessage, color: "#E6BC73" };
  }
  const c = lookupCommit(ws.directory);
  const br = ws.branch || c?.branch;
  if (br && c?.msg) {
    return { text: c.msg, color: "#9E8E7C" };
  }
  return null;
}

function workspaceCard(w, entry) {
  const inCubby = () => Boolean(entry().groupId);

  return VStack({ alignment: "leading", spacing: 0 }, [
    // Subtle top rim (brass highlight when selected, dark recess shadow inside folder cubby)
    Rectangle()
      .fill(() =>
        isSelected(w())
          ? "#C89E6877"
          : inCubby()
            ? "#130F0CBB"
            : "#614D3B44"
      )
      .frame({ maxWidth: "infinity", height: 1 }),

    VStack({ alignment: "leading", spacing: 4 }, [
      // Row 1: icon + title + live agent status + unread tag
      HStack({ spacing: 7 }, [
        Image(() => wsIcon(w()).name)
          .font(11.5)
          .color(() => wsIcon(w()).color)
          .fixedSize("horizontal"),
        Text(() => displayTitle(w()) || "Workspace")
          .font(13)
          .weight(() => (isSelected(w()) ? "bold" : "semibold"))
          .color(() => (isSelected(w()) ? "#FAF2E6" : "#EAE0D0"))
          .lineLimit(1)
          .truncation("tail"),
        Spacer(),
        Text(() => agentBadge(w()).text)
          .font(9)
          .bold()
          .color(() => agentBadge(w()).color)
          .paddingHorizontal(() => (agentBadge(w()).text ? 5.5 : 0))
          .paddingVertical(() => (agentBadge(w()).text ? 1.5 : 0))
          .background(() => agentBadge(w()).bg)
          .cornerRadius(4)
          .lineLimit(1)
          .fixedSize("horizontal"),
        Text(() => ((w()?.unread ?? 0) > 0 ? `${w().unread}` : ""))
          .font(9)
          .bold()
          .color("#FAF2E6")
          .paddingHorizontal(() => ((w()?.unread ?? 0) > 0 ? 5 : 0))
          .paddingVertical(() => ((w()?.unread ?? 0) > 0 ? 1.5 : 0))
          .background(() => ((w()?.unread ?? 0) > 0 ? "#D16654" : "clear"))
          .cornerRadius(4)
          .lineLimit(1)
          .fixedSize("horizontal"),
      ]),

      // Row 2: branch or directory + commit hash / tab count
      HStack({ spacing: 5 }, [
        Image(() => ((w()?.branch || lookupCommit(w()?.directory)?.branch) ? "arrow.triangle.branch" : "folder"))
          .font(9.5)
          .color(() => ((w()?.branch || lookupCommit(w()?.directory)?.branch) ? "#C89E68" : "#8F7F6E"))
          .fixedSize("horizontal"),
        Text(() => w()?.branch || lookupCommit(w()?.directory)?.branch || shortDir(w()?.directory) || "—")
          .font(10)
          .monospaced()
          .color(() => ((w()?.branch || lookupCommit(w()?.directory)?.branch) ? "#D4C5B1" : "#9E8E7C"))
          .lineLimit(1)
          .truncation("tail"),
        Spacer(),
        Text(() => {
          const c = lookupCommit(w()?.directory);
          const br = w()?.branch || c?.branch;
          return br && c ? `#${c.hash}` : "";
        })
          .font(9)
          .monospaced()
          .color("#62A39A")
          .lineLimit(1)
          .fixedSize("horizontal"),
        Text(() => {
          const ports = w()?.ports ?? [];
          if (ports.length > 0) return `:${ports[0]}`;
          const tc = w()?.tabCount ?? 0;
          return tc > 1 ? `${tc} вкл` : "";
        })
          .font(9)
          .monospaced()
          .color(() => ((w()?.ports ?? []).length > 0 ? "#7EC2B8" : "#9E8E7C"))
          .lineLimit(1)
          .fixedSize("horizontal"),
      ]),

      // Optional Row 3: mounts ONLY when there is a commit subject or unread agent message (no dead empty space!)
      ForEach(
        {
          items: () => {
            const note = cardSubnote(w());
            return note ? [{ id: "note", ...note }] : [];
          },
          key: (x) => x.id,
        },
        (note) =>
          Text(() => note().text)
            .font(9.5)
            .color(() => note().color)
            .lineLimit(1)
            .truncation("tail")
      ),
    ])
      .paddingVertical(8)
      .paddingHorizontal(10),

    // Bottom wooden shelf ledge that this cubby/item rests on
    Rectangle()
      .fill(() => {
        const dp = dropPreview();
        if (dp && dp.targetGroupId && entry().groupId === dp.targetGroupId) return "#62A39ACC";
        if (isSelected(w())) return "#8C6B48";
        return inCubby() ? "#463628" : "#524030";
      })
      .frame({ maxWidth: "infinity", height: 2 }),
  ])
    .background(() =>
      isSelected(w())
        ? "#362B22F2"
        : inCubby()
          ? "#1B1612EB"
          : "#251E19E0"
    )
    .hoverBackground("#30261EEE")
    .cornerRadius(5)
    .borderColor(() => {
      const dp = dropPreview();
      if (dp && dragState()?.id === w()?.id) {
        return dp.kind === "in_folder" ? "#62A39AEE" : "#D4A55AEE";
      }
      if (dp && dp.targetGroupId && entry().groupId === dp.targetGroupId) {
        return "#62A39A88";
      }
      return isSelected(w())
        ? "#B88E5EBB"
        : inCubby()
          ? "#3A2E2388"
          : "#46372A77";
    })
    .borderWidth(1)
    .marginLeading(() => (inCubby() ? 8 : 0))
    .paddingTrailing(() => (inCubby() ? 2 : 0))
    .frame({ maxWidth: "infinity" })
    .block(() => (entry().groupId ? "h:" + entry().groupId : null))
    .cursor("pointer")
    .onTap(() => selectWorkspace(w()?.id))
    .onDoubleTap(() => setEditingId(w()?.id))
    .contextMenu(workspaceMenu(w));
}

function workspaceEditCard(w, entry) {
  return VStack({ alignment: "leading", spacing: 0 }, [
    HStack({ spacing: 8 }, [
      TextField(() => w()?.title ?? "", {
        placeholder: "название воркспейса",
        onSubmit: (t) => {
          const title = (t ?? "").trim();
          if (title && w()?.id) {
            titleOverride.set(w().id, title);
            setTitleTick(titleTick() + 1);
            cmux("workspace.action", { action: "rename", workspace_id: w().id, title });
          }
          setEditingId(null);
        },
        onCancel: () => setEditingId(null),
      }).font(13),
    ])
      .paddingVertical(8)
      .paddingHorizontal(10),
    woodBevel("#8C6B48", 2),
  ])
    .background("#362B22F2")
    .cornerRadius(5)
    .borderColor("#B88E5ECC")
    .borderWidth(1)
    .marginLeading(() => (entry().groupId ? 8 : 0))
    .frame({ maxWidth: "infinity" });
}

// --- Native cmux groups (folders) + drag-and-drop state ---
let selectOverride = null;
const [selectTick, setSelectTick] = signal(0);

function isSelected(w) {
  selectTick();
  if (!w) return false;
  if (selectOverride) {
    if (data.selectedId() === selectOverride) selectOverride = null;
    else return w.id === selectOverride;
  }
  return !!w.selected;
}

function selectWorkspace(id) {
  if (!id) return;
  selectOverride = id;
  setSelectTick(selectTick() + 1);
  cmux("workspace.select", { workspace_id: id });
}

const closedOverride = new Set();
const [closeTick, setCloseTick] = signal(0);
let orderOverride = null;
const [orderTick, setOrderTick] = signal(0);

function setOrderOverride(ids) {
  orderOverride = ids;
  setOrderTick(orderTick() + 1);
}

function visibleWorkspaces() {
  closeTick();
  orderTick();
  let ws = data.workspaces() ?? [];
  for (const id of Array.from(closedOverride)) {
    if (!ws.some((w) => w.id === id)) closedOverride.delete(id);
  }
  ws = ws.filter((w) => !closedOverride.has(w.id));
  if (orderOverride) {
    const actual = ws.map((w) => w.id).join(",");
    const wanted = orderOverride.filter((id) => ws.some((w) => w.id === id)).join(",");
    if (actual === wanted) {
      orderOverride = null;
    } else {
      const rank = new Map(orderOverride.map((id, i) => [id, i]));
      ws = [...ws].sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9));
    }
  }
  return ws;
}

function closeWorkspace(id) {
  if (!id) return;
  closedOverride.add(id);
  setCloseTick(closeTick() + 1);
  cmux("workspace.close", { workspace_id: id });
}

const titleOverride = new Map();
const [titleTick, setTitleTick] = signal(0);

function displayTitle(w) {
  titleTick();
  if (!w) return "";
  if (titleOverride.has(w.id)) {
    const t = titleOverride.get(w.id);
    if (w.title === t) titleOverride.delete(w.id);
    else return t;
  }
  return w.title;
}

const [editingId, setEditingId] = signal(null);
const [creatingFolder, setCreatingFolder] = signal(false);

const collapseOverride = new Map();
const [collapseTick, setCollapseTick] = signal(0);

function isCollapsed(g) {
  collapseTick();
  if (!g) return false;
  if (collapseOverride.has(g.id)) {
    const v = collapseOverride.get(g.id);
    if (v === g.collapsed) collapseOverride.delete(g.id);
    else return v;
  }
  return !!g.collapsed;
}

function toggleCollapse(g) {
  if (!g) return;
  const next = !isCollapsed(g);
  collapseOverride.set(g.id, next);
  setCollapseTick(collapseTick() + 1);
  cmux(next ? "workspace.group.collapse" : "workspace.group.expand", { group_id: g.id });
}

const deletedGroups = new Set();
const [groupDeleteTick, setGroupDeleteTick] = signal(0);

function visibleGroups() {
  groupDeleteTick();
  const gs = data.groups() ?? [];
  for (const id of Array.from(deletedGroups)) {
    if (!gs.some((g) => g.id === id)) deletedGroups.delete(id);
  }
  return gs.filter((g) => !deletedGroups.has(g.id));
}

function removeFolder(groupId, closeMembers) {
  if (!groupId) return;
  const g = groupById(groupId);
  const memberIds = membersOf(groupId).map((w) => w.id);
  const anchorId = g?.anchorId;
  deletedGroups.add(groupId);
  setGroupDeleteTick(groupDeleteTick() + 1);

  if (closeMembers) {
    cmux("workspace.group.action", { group_id: groupId, action: "delete" });
    cmux("workspace.group.action", { group_id: groupId, action: "ungroup" });
    const total = visibleWorkspaces().length;
    let remaining = total;
    for (const mid of memberIds) {
      if (remaining > 1) {
        closeWorkspace(mid);
        remaining -= 1;
      }
    }
  } else {
    cmux("workspace.group.action", { group_id: groupId, action: "ungroup" });
    if (anchorId && memberIds.length === 1 && visibleWorkspaces().length > 1) {
      const anchorWs = visibleWorkspaces().find((w) => w.id === anchorId);
      if (anchorWs && anchorWs.title === g?.name) {
        closeWorkspace(anchorId);
      }
    }
  }
}

const groupById = (id) => visibleGroups().find((g) => g.id === id);
const membersOf = (id) => visibleWorkspaces().filter((w) => w.group === id);
const memberRowsOf = (id) => {
  const g = groupById(id);
  return membersOf(id).filter((w) => !g || w.id !== g.anchorId);
};

const flatEntries = computed(() => {
  const ws = visibleWorkspaces();
  const groups = new Map(visibleGroups().map((g) => [g.id, g]));
  const editing = editingId();
  const wsEntry = (w, groupId) => ({
    kind: "ws",
    id: w.id + (editing === w.id ? ":edit" : ""),
    wsId: w.id,
    editing: editing === w.id,
    groupId,
  });
  const groupSection = (g) => {
    const out = [
      {
        kind: "header",
        id: "h:" + g.id + (editing === "h:" + g.id ? ":edit" : ""),
        groupId: g.id,
        editing: editing === "h:" + g.id,
      },
    ];
    if (!isCollapsed(g)) {
      for (const m of memberRowsOf(g.id)) out.push(wsEntry(m, g.id));
    }
    return out;
  };

  const pinned = [];
  const rest = [];
  const seen = new Set();
  for (const w of ws) {
    if (w.group && groups.has(w.group)) {
      const g = groups.get(w.group);
      const isAnchor = w.id === g.anchorId || !ws.some((x) => x.id === g.anchorId);
      if (seen.has(g.id) || !isAnchor) continue;
      seen.add(g.id);
      (g.pinned ? pinned : rest).push(...groupSection(g));
    } else if (!w.group) {
      (w.pinned ? pinned : rest).push(wsEntry(w, null));
    }
  }
  for (const g of groups.values()) {
    if (!seen.has(g.id)) {
      seen.add(g.id);
      (g.pinned ? pinned : rest).push(...groupSection(g));
    }
  }
  return [...pinned, ...rest];
});

const [dragState, setDragState] = signal(null);

function resolveDropInfo(id, index, side) {
  const ws = visibleWorkspaces();
  const dragged = ws.find((w) => w.id === id);
  if (!dragged) return { container: null, nextWorkspace: null };

  const entries = flatEntries().filter((e) => e.id !== id);
  let prev = null;
  for (let i = index - 1; i >= 0; i -= 1) {
    prev = entries[i];
    break;
  }
  const nextEntry = entries.slice(index).find((e) => e.kind === "ws" || e.kind === "header") ?? null;
  const nextRefId = nextEntry
    ? nextEntry.kind === "header"
      ? groupById(nextEntry.groupId)?.anchorId
      : nextEntry.wsId ?? nextEntry.id
    : null;
  const nextWorkspace = nextRefId ? ws.find((w) => w.id === nextRefId) : null;

  let container;
  if (side === "below") {
    container = nextEntry && nextEntry.kind === "ws" ? nextEntry.groupId : null;
  } else {
    container = prev ? prev.groupId : null;
    if (prev && prev.kind === "header") {
      const g = groupById(prev.groupId);
      if (g && isCollapsed(g) && dragged.group !== g.id) container = null;
    }
  }
  return { container, nextWorkspace };
}

const dropPreview = computed(() => {
  const d = dragState();
  if (!d) return null;
  if (d.block || (d.id && d.id.startsWith("h:"))) {
    return {
      kind: "folder",
      targetGroupId: null,
      label: "↕ полка",
      color: "#D9885F",
      bg: "#D9885F26",
    };
  }
  const { container } = resolveDropInfo(d.id, d.index, d.side);
  if (container) {
    const g = groupById(container);
    return {
      kind: "in_folder",
      targetGroupId: container,
      label: `→ на полку «${g?.name || "Папка"}»`,
      color: "#62A39A",
      bg: "#62A39A26",
    };
  }
  return {
    kind: "outside",
    targetGroupId: null,
    label: "↗ отдельно",
    color: "#D4A55A",
    bg: "#D4A55A26",
  };
});

function handleMove(id, index, extra) {
  const ws = visibleWorkspaces();

  if (extra && extra.block && id.startsWith("h:")) {
    const gid = id.slice(2);
    const memberIds = new Set(membersOf(gid).map((w) => w.id));
    const entries = flatEntries().filter((e) => e.id !== id && e.groupId !== gid);
    const nextEntry = entries.slice(index).find((e) => e.kind === "ws" || e.kind === "header");
    const nextId = nextEntry
      ? nextEntry.kind === "header"
        ? groupById(nextEntry.groupId)?.anchorId
        : nextEntry.wsId
      : null;
    const anchorId = groupById(gid)?.anchorId;
    const blockIds = ws.map((x) => x.id).filter((x) => memberIds.has(x));
    if (anchorId && blockIds.includes(anchorId)) {
      blockIds.splice(blockIds.indexOf(anchorId), 1);
      blockIds.unshift(anchorId);
    }
    const rest = ws.map((x) => x.id).filter((x) => !memberIds.has(x));
    let insertAt = nextId ? rest.indexOf(nextId) : rest.length;
    if (insertAt < 0) insertAt = rest.length;
    const full = [...rest.slice(0, insertAt), ...blockIds, ...rest.slice(insertAt)];
    setOrderOverride(full);
    cmux("workspace.reorder_many", { workspace_ids: JSON.stringify(full) });
    return;
  }

  const dragged = ws.find((w) => w.id === id);
  if (!dragged) return;

  const { container, nextWorkspace } = resolveDropInfo(id, index, extra?.side);

  if ((dragged.group ?? null) !== container) {
    if (container) {
      cmux("workspace.group.add", { group_id: container, workspace_id: id });
    } else {
      cmux("workspace.group.remove", { workspace_id: id });
    }
  }

  if (nextWorkspace) {
    const draggedPosition = ws.findIndex((w) => w.id === dragged.id);
    const before = ws.findIndex((w) => w.id === nextWorkspace.id);
    const target = draggedPosition < before ? before - 1 : before;
    cmux("workspace.reorder", { workspace_id: id, index: target });
  } else {
    cmux("workspace.reorder", { workspace_id: id, index: ws.length - 1 });
  }
}

function workspaceMenu(w) {
  const groupItems = visibleGroups().map((g) =>
    Button(
      () => groupById(g.id)?.name ?? "",
      () => cmux("workspace.group.add", { group_id: g.id, workspace_id: w().id })
    )
  );
  return [
    Button("Запустить Agy здесь", () => {
      selectWorkspace(w().id);
      cmux("surface.create", { workspace_id: w().id, initial_input: "agy\n" });
    }),
    Button("Запустить Codex здесь", () => {
      selectWorkspace(w().id);
      cmux("surface.create", { workspace_id: w().id, initial_input: "codex\n" });
    }),
    Divider(),
    Button("Создать полку с этим", () => {
      cmux("workspace.group.create", {
        name: "Новая полка",
        child_workspace_ids: JSON.stringify([w().id]),
      });
    }),
    Menu("Поставить на полку", groupItems),
    Button("Снять с полки", () =>
      cmux("workspace.group.remove", { workspace_id: w().id })
    ),
    Divider(),
    Button("Переименовать", () => setEditingId(w().id)),
    Button("Открыть в Finder", () => {
      if (w()?.directory) openURL("file://" + w().directory);
    }),
    Button("Скопировать путь", () => {
      if (w()?.directory) clipboard.write(w().directory);
    }),
    Divider(),
    Button(
      () => (w()?.pinned ? "Unpin" : "Pin"),
      () =>
        cmux("workspace.action", {
          workspace_id: w().id,
          action: w()?.pinned ? "unpin" : "pin",
        })
    ),
    Button("Mark Read", () =>
      cmux("workspace.action", { workspace_id: w().id, action: "mark_read" })
    ),
    Divider(),
    Button("Close Workspace", () => closeWorkspace(w()?.id)).destructive(),
  ];
}

// Wooden Cabinet Shelf Plank header (no side stick, no circles, lowercase aesthetic)
function groupHeader(groupId) {
  const g = () => groupById(groupId) ?? { id: groupId, name: "", collapsed: false, pinned: false };
  const anchor = () => (data.workspaces() ?? []).find((w) => w.id === g().anchorId);
  const isDropTarget = () => dropPreview()?.targetGroupId === groupId;

  return VStack({ alignment: "leading", spacing: 0 }, [
    // Top lit bevel of wooden shelf plank
    Rectangle()
      .fill(() => (isDropTarget() ? "#62A39A99" : "#7D634B77"))
      .frame({ maxWidth: "infinity", height: 1 }),

    HStack({ spacing: 6 }, [
      Image("chevron.right")
        .font(9.5)
        .weight("bold")
        .color("#C8A87E")
        .rotation(() => (isCollapsed(g()) ? 0 : 90))
        .frame({ width: 12, height: 15 }),
      Text(() => (g().name || "полка").toLowerCase())
        .font(11.5)
        .bold()
        .monospaced()
        .color(() => (isDropTarget() ? "#FAF2E6" : "#EADBC5"))
        .lineLimit(1)
        .truncation("tail"),
      Spacer(),
      // Recessed tag with item count
      Text(() => (isDropTarget() ? "→ сюда" : `${memberRowsOf(groupId).length}`))
        .font(9)
        .bold()
        .monospaced()
        .color(() => (isDropTarget() ? "#7EC2B8" : "#D4B384"))
        .paddingHorizontal(6)
        .paddingVertical(1.5)
        .background(() => (isDropTarget() ? "#62A39A28" : "#1F1813"))
        .cornerRadius(3.5)
        .borderColor(() => (isDropTarget() ? "#62A39AAA" : "#8F704D66"))
        .borderWidth(1)
        .lineLimit(1)
        .fixedSize("horizontal"),
    ])
      .paddingVertical(6.5)
      .paddingHorizontal(9),

    // Thick wooden shelf plank front edge + under-shelf shadow
    Rectangle()
      .fill(() => (isDropTarget() ? "#62A39ACC" : "#664E39"))
      .frame({ maxWidth: "infinity", height: 3 }),
    woodBevel("#120E0B", 1),
  ])
    .background(() =>
      isDropTarget()
        ? "#21322EEE"
        : isSelected(anchor())
          ? "#3B2F24F2"
          : "#31261DF0"
    )
    .hoverBackground("#3A2E23F5")
    .cornerRadius(5)
    .borderColor(() => (isDropTarget() ? "#62A39AEE" : "#544130AA"))
    .borderWidth(1)
    .frame({ maxWidth: "infinity" })
    .fixed()
    .block("h:" + groupId)
    .cursor("pointer")
    .onTap(() => toggleCollapse(g()))
    .onDoubleTap(() => setEditingId("h:" + groupId))
    .contextMenu([
      Button("Переименовать полку", () => setEditingId("h:" + groupId)),
      Button(() => (isCollapsed(g()) ? "Развернуть" : "Свернуть"), () => toggleCollapse(g())),
      Button(() => (g().pinned ? "Открепить полку" : "Закрепить полку"), () =>
        cmux("workspace.group.action", {
          group_id: groupId,
          action: g().pinned ? "unpin" : "pin",
        })
      ),
      Divider(),
      Button("Убрать полку (оставить терминалы)", () => removeFolder(groupId, false)),
      Button("Удалить полку и терминалы", () => removeFolder(groupId, true)).destructive(),
    ]);
}

function groupEditRow(groupId) {
  const g = () => groupById(groupId);
  return VStack({ alignment: "leading", spacing: 0 }, [
    HStack({ spacing: 7 }, [
      TextField(() => g()?.name ?? "", {
        placeholder: "название полки",
        onSubmit: (t) => {
          const name = (t ?? "").trim();
          if (name) cmux("workspace.group.rename", { group_id: groupId, name });
          setEditingId(null);
        },
        onCancel: () => setEditingId(null),
      }).font(11.5).bold(),
    ])
      .paddingVertical(6.5)
      .paddingHorizontal(9),
    woodBevel("#8C6B48", 3),
  ])
    .background("#3B2F24F2")
    .cornerRadius(5)
    .borderColor("#B88E5ECC")
    .borderWidth(1)
    .frame({ maxWidth: "infinity" })
    .fixed();
}

function createEducationFolder() {
  const eduIds = visibleWorkspaces()
    .filter((w) => eduRank(w) > 0 && !w.group)
    .sort((a, b) => eduRank(a) - eduRank(b))
    .map((w) => w.id);
  cmux("workspace.group.create", {
    name: "education",
    child_workspace_ids: JSON.stringify(eduIds),
  });
}

function newFolderButton() {
  return VStack({ alignment: "leading", spacing: 0 }, [
    woodBevel("#755D4766", 1),
    HStack({ spacing: 5 }, [
      Spacer(),
      Text("полка")
        .font(10.5)
        .weight("semibold")
        .color("#E8D8C3")
        .lineLimit(1)
        .fixedSize("horizontal"),
      Spacer(),
    ])
      .paddingVertical(5.5)
      .paddingHorizontal(8),
    woodBevel("#54402F", 2),
  ])
    .background("#2C231BE8")
    .hoverBackground("#382D23F2")
    .cornerRadius(4.5)
    .borderColor("#4D3C2D99")
    .borderWidth(1)
    .frame({ maxWidth: "infinity" })
    .cursor("pointer")
    .onTap(() => setCreatingFolder(true))
    .contextMenu([
      Button("Новая пустая полка", () => setCreatingFolder(true)),
      Button("Собрать полку education", () => createEducationFolder()),
    ]);
}

// Wide bottom wooden cabinet drawer (clean, no dots, lowercase)
function newWorkspaceButton() {
  const projectMenuItems = PROJECTS.map((p) =>
    Button(`${p.name} (${p.shortCwd})`, () =>
      cmux("workspace.create", { name: p.name, cwd: p.cwd })
    )
  );
  const menuItems = [
    Button("Пустой воркспейс (~)", () =>
      cmux("workspace.create", { cwd: HOME_DIR })
    ),
    ...(projectMenuItems.length > 0 ? [Divider(), ...projectMenuItems] : []),
  ];

  return VStack({ alignment: "leading", spacing: 0 }, [
    woodBevel("#7A614A66", 1),
    HStack({ spacing: 0 }, [
      Spacer(),
      HStack({ spacing: 6 }, [
        Text("новый воркспейс")
          .font(11)
          .weight("semibold")
          .color("#E6D4BA")
          .lineLimit(1)
          .fixedSize("horizontal"),
      ])
        .paddingVertical(4)
        .paddingHorizontal(14)
        .background("#1E1712")
        .cornerRadius(3.5)
        .borderColor("#9E7D5666")
        .borderWidth(1),
      Spacer(),
    ])
      .paddingVertical(6)
      .paddingHorizontal(10),
    woodBevel("#594432", 2.5),
  ])
    .background("#2C231BE8")
    .hoverBackground("#382D23F2")
    .cornerRadius(5)
    .borderColor("#4D3C2D99")
    .borderWidth(1)
    .frame({ maxWidth: "infinity" })
    .cursor("pointer")
    .onTap(() => cmux("workspace.create", { cwd: HOME_DIR }))
    .contextMenu(menuItems);
}

sidebar(
  () =>
    VStack({ alignment: "leading", spacing: 9 }, [
      limitsCard(),

      newFolderButton(),

      // Live drag destination tag (mounts only while dragging)
      ForEach(
        {
          items: () => (dropPreview() ? [{ id: "drop-pill" }] : []),
          key: (x) => x.id,
        },
        () =>
          HStack({ spacing: 6 }, [
            Spacer(),
            Text(() => dropPreview()?.label ?? "")
              .font(9.5)
              .bold()
              .color(() => dropPreview()?.color ?? "clear")
              .paddingHorizontal(8)
              .paddingVertical(3)
              .background(() => dropPreview()?.bg ?? "clear")
              .cornerRadius(4)
              .lineLimit(1),
            Spacer(),
          ])
      ),

      // Inline new shelf input (mounts only while creating)
      ForEach(
        {
          items: () => (creatingFolder() ? [{ id: "new-folder-input" }] : []),
          key: (x) => x.id,
        },
        () =>
          VStack({ alignment: "leading", spacing: 0 }, [
            HStack({ spacing: 7 }, [
              TextField("", {
                placeholder: "название полки…",
                onSubmit: (t) => {
                  const name = (t ?? "").trim();
                  if (name) {
                    cmux("workspace.group.create", { name });
                  }
                  setCreatingFolder(false);
                },
                onCancel: () => setCreatingFolder(false),
              }).font(11.5).bold(),
            ])
              .paddingVertical(6.5)
              .paddingHorizontal(9),
            woodBevel("#8C6B48", 2.5),
          ])
            .background("#3B2F24F2")
            .cornerRadius(5)
            .borderColor("#B88E5ECC")
            .borderWidth(1)
            .frame({ maxWidth: "infinity" })
      ),

      // Single flat drag-and-drop cabinet of shelves + workspace cubbies
      Reorderable(
        {
          items: flatEntries,
          key: (e) => e.id,
          spacing: 5,
          onDragChange: setDragState,
          onMove: handleMove,
        },
        (e) => {
          const entry = e();
          if (entry.kind === "header") {
            return entry.editing ? groupEditRow(entry.groupId) : groupHeader(entry.groupId);
          }
          const w = () => (data.workspaces() ?? []).find((x) => x.id === entry.wsId);
          return entry.editing ? workspaceEditCard(w, e) : workspaceCard(w, e);
        }
      ),

      newWorkspaceButton(),
      Spacer(),
    ]).padding(10)
);
