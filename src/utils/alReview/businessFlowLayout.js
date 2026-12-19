/**
 * Auto-layout for the Step 1 business flowchart.
 *
 * Pure function: takes `{ nodes, edges }` and returns everything the SVG needs
 * (canvas size, node boxes, label lines and edge paths). No DOM, no Vue.
 *
 * Layout rules:
 *  - BFS from the first `start` node (or first root) assigns columns left → right on row 0.
 *  - Targets of `error` edges / `error` nodes drop to row 1 under their source.
 *  - `route: "top"` edges skip one column and are drawn as an arc above the row.
 *  - Unreached nodes are appended as extra columns; nodes sharing a cell stack downward.
 */
import { wrapText } from './text'

const COL_SPACING = 178
const ROW_SPACING = 112
const PAD_X = 95
const LINE_HEIGHT = 14

const NODE_SIZE = {
  decision: { w: 156, h: 88 },
  default: { w: 144, h: 58 },
}

function assignGrid (nodes, edges) {
  const nodeMap = new Map(nodes.map(n => [n.id, n]))
  const outEdges = new Map(nodes.map(n => [n.id, []]))
  const inDegree = new Map(nodes.map(n => [n.id, 0]))
  for (const e of edges) {
    outEdges.get(e.from).push(e)
    inDegree.set(e.to, inDegree.get(e.to) + 1)
  }

  const col = new Map()
  const row = new Map()
  const root = nodes.find(n => n.type === 'start' || inDegree.get(n.id) === 0) || nodes[0]
  col.set(root.id, 0)
  row.set(root.id, 0)

  const queue = [root.id]
  while (queue.length > 0) {
    const current = queue.shift()
    const c = col.get(current)
    for (const e of outEdges.get(current)) {
      const target = nodeMap.get(e.to)
      if (!target) continue

      if (target.type === 'error' || e.style === 'error') {
        if (!col.has(target.id)) {
          col.set(target.id, c)
          row.set(target.id, 1)
        }
        continue
      }
      if (e.route === 'top' && col.has(target.id)) continue

      if (!col.has(target.id)) {
        col.set(target.id, e.route === 'top' ? c + 2 : c + 1)
        row.set(target.id, 0)
        queue.push(target.id)
      }
    }
  }

  // Unreached nodes get their own column; nodes sharing a cell stack downward.
  let maxCol = Math.max(0, ...col.values())
  const cellCount = new Map()
  for (const n of nodes) {
    if (!col.has(n.id)) {
      maxCol += 1
      col.set(n.id, maxCol)
      row.set(n.id, 0)
    }
    const cell = `${col.get(n.id)}:${row.get(n.id)}`
    const stackIdx = cellCount.get(cell) || 0
    if (stackIdx > 0) row.set(n.id, row.get(n.id) + stackIdx)
    cellCount.set(cell, stackIdx + 1)
  }

  return { nodeMap, col, row }
}

function edgeTone (edge, target) {
  if (edge.style === 'error' || target?.type === 'error') return 'error'
  if (edge.style === 'success') return 'success'
  return 'default'
}

function isArcEdge (edge, col, row) {
  const colDiff = col.get(edge.to) - col.get(edge.from)
  return edge.route === 'top' || (colDiff > 1 && row.get(edge.from) === row.get(edge.to))
}

function buildEdgeGeometry (edge, a, b, col) {
  // Arc above the row (bypass jump).
  if (edge.isArc) {
    const topY = Math.min(a.y - a.h / 2, b.y - b.h / 2) - 28
    return {
      d: `M ${a.x} ${a.y - a.h / 2} L ${a.x} ${topY} L ${b.x} ${topY} L ${b.x} ${b.y - b.h / 2 - 2}`,
      label: { x: (a.x + b.x) / 2, y: topY - 7, anchor: 'middle' },
    }
  }

  // Straight down inside the same column.
  if (col.get(edge.from) === col.get(edge.to) && b.y > a.y) {
    const y1 = a.y + a.h / 2
    const y2 = b.y - b.h / 2 - 2
    return {
      d: `M ${a.x} ${y1} L ${b.x} ${y2}`,
      label: { x: a.x - 9, y: (y1 + y2) / 2 + 4, anchor: 'end' },
    }
  }

  const x1 = a.x + a.w / 2
  const x2 = b.x - b.w / 2 - 2
  const y1 = a.y
  const y2 = b.y

  // Straight horizontal.
  if (Math.abs(y1 - y2) < 4) {
    return {
      d: `M ${x1} ${y1} L ${x2} ${y2}`,
      label: { x: (x1 + x2) / 2, y: y1 - 8, anchor: 'middle' },
    }
  }

  // Elbow.
  const midX = (x1 + x2) / 2
  return {
    d: `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`,
    label: { x: midX, y: Math.min(y1, y2) - 6, anchor: 'middle' },
  }
}

/**
 * Label lines are centered in the box. The sub-label is not drawn in the SVG:
 * it is shown in the floating hover preview, so only its text is returned.
 */
function buildNodeText (node, box) {
  const type = node.type || 'process'
  const lines = wrapText(node.label, type === 'decision' ? 18 : 20)
  const startY = box.y - ((lines.length - 1) * LINE_HEIGHT) / 2 + 4
  return {
    label: node.label,
    lines: lines.map((text, i) => ({ text, y: startY + i * LINE_HEIGHT })),
    sub: node.sub || '',
  }
}

/**
 * @param {{ nodes: object[], edges: object[] }} data validated Step 1 data
 * @returns {{ width: number, height: number, nodes: object[], edges: object[] }}
 */
export function layoutBusinessFlow (data) {
  const { nodes, edges } = data
  const { nodeMap, col, row } = assignGrid(nodes, edges)

  const maxCol = Math.max(0, ...col.values())
  const maxRow = Math.max(0, ...row.values())
  const hasArc = edges.some(e => isArcEdge(e, col, row))
  const padY = hasArc ? 96 : 64

  const width = Math.max(760, maxCol * COL_SPACING + PAD_X * 2 + 20)
  const height = Math.max(maxRow > 0 ? 250 : 165, maxRow * ROW_SPACING + padY + 95)

  const boxes = new Map()
  for (const n of nodes) {
    const size = NODE_SIZE[n.type] || NODE_SIZE.default
    boxes.set(n.id, {
      x: PAD_X + col.get(n.id) * COL_SPACING,
      y: padY + row.get(n.id) * ROW_SPACING,
      ...size,
    })
  }

  const layoutNodes = nodes.map(n => {
    const box = boxes.get(n.id)
    return { id: n.id, type: n.type || 'process', ...box, ...buildNodeText(n, box) }
  })

  const layoutEdges = edges.map((e, idx) => {
    const geometry = buildEdgeGeometry(
      { ...e, isArc: isArcEdge(e, col, row) },
      boxes.get(e.from),
      boxes.get(e.to),
      col,
    )
    return {
      key: `${e.from}-${e.to}-${idx}`,
      tone: edgeTone(e, nodeMap.get(e.to)),
      d: geometry.d,
      label: e.label ? { text: e.label, ...geometry.label } : null,
    }
  })

  return { width, height, nodes: layoutNodes, edges: layoutEdges }
}
