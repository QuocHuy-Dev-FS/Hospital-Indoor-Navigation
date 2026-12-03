// PDR một tầng. Tọa độ dùng mét và góc tính theo chiều kim đồng hồ từ trục -z.
const MIN_ALIGNMENT = Math.cos(55 * Math.PI / 180);
const SAME_DIRECTION = Math.cos(5 * Math.PI / 180);
const BRANCH_MARGIN = 0.12;
const MIN_EDGE_LENGTH = 0.001;
const DOOR_CONNECTOR_LENGTH = 0.1;

export function mapBearing(from, to) {
  if (!from || !to || from.floorId !== to.floorId) return null;
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  if (!Number.isFinite(dx) || !Number.isFinite(dz) || Math.hypot(dx, dz) < 0.1) return null;
  return Math.atan2(dx, -dz);
}

export function isPdrStepLength(length) {
  return Number.isFinite(length) && length >= 0.2 && length <= 1.5;
}

export function createPdrTrack(nodes, edges, anchorId) {
  const anchor = nodes.find((node) => node.id === anchorId);
  if (!anchor) return null;

  const floorNodes = new Map(nodes.filter((node) => node.floorId === anchor.floorId &&
    Number.isFinite(node.x) && Number.isFinite(node.z)).map((node) => [node.id, node]));
  const outgoing = new Map();

  function addLeg(from, to, length, edge) {
    const leg = { from, to, length, edge, dx: (to.x - from.x) / length, dz: (to.z - from.z) / length };
    if (!outgoing.has(from.id)) outgoing.set(from.id, []);
    outgoing.get(from.id).push(leg);
    return leg;
  }

  for (const edge of edges) {
    if (edge.type !== 'walk' || edge.restricted) continue;
    const from = floorNodes.get(edge.from);
    const to = floorNodes.get(edge.to);
    if (!from || !to) continue;
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    if (length < MIN_EDGE_LENGTH) continue;
    const forward = addLeg(from, to, length, edge);
    if (edge.bidirectional) {
      const reverse = addLeg(to, from, length, edge);
      forward.reverse = reverse;
      reverse.reverse = forward;
    }
  }
  if (!outgoing.has(anchor.id)) return null;

  // Điểm hiện tại nằm ở một nút hoặc trên một cạnh có hướng.
  let current = { node: anchor };

  function point() {
    const { node, leg, offset } = current;
    if (node) return { x: node.x, y: node.y, z: node.z, floorId: node.floorId };
    const fraction = offset / leg.length;
    const y = (leg.from.y ?? 0) * (1 - fraction) + (leg.to.y ?? 0) * fraction;
    return { x: leg.from.x + leg.dx * offset, y, z: leg.from.z + leg.dz * offset, floorId: anchor.floorId };
  }

  function step(length, bearing) {
    if (!isPdrStepLength(length) || !Number.isFinite(bearing)) return 'unmatched';
    const east = Math.sin(bearing);
    const south = -Math.cos(bearing);
    const alignment = (leg) => leg.dx * east + leg.dz * south;
    function optionsFrom(node, previous) {
      const legs = (outgoing.get(node.id) ?? []).filter((leg) => leg.edge !== previous);
      const aligned = legs.filter((leg) => alignment(leg) >= MIN_ALIGNMENT);
      // Các cửa trên cùng trục với cạnh hành lang là nhánh cụt của graph mẫu.
      // Chỉ ưu tiên hành lang khi hai cạnh gần như trùng hướng từ đúng một nút.
      const corridors = aligned.filter((leg) => leg.to.kind === 'junction');
      return aligned.filter((leg) => leg.to.kind !== 'door' || !corridors.some((corridor) =>
        corridor.dx * leg.dx + corridor.dz * leg.dz >= SAME_DIRECTION))
        .sort((a, b) => alignment(b) - alignment(a));
    }
    const isAmbiguous = (options) => options.length > 1 && alignment(options[0]) - alignment(options[1]) < BRANCH_MARGIN;

    let remaining = length;
    let next = current;
    let previous;
    const visited = new Set();

    while (remaining > MIN_EDGE_LENGTH) {
      let { leg, offset } = next;
      if (next.node) {
        const options = optionsFrom(next.node, previous);
        if (isAmbiguous(options)) return 'ambiguous';
        leg = options[0];
        if (!leg && next.node.kind === 'door') {
          // Một số mốc cửa lệch nút hành lang 2 cm theo trục ngược chiều đi.
          const connectors = (outgoing.get(next.node.id) ?? []).filter((connector) =>
            connector.length < DOOR_CONNECTOR_LENGTH && connector.to.kind === 'junction' &&
            optionsFrom(connector.to, connector.edge).length);
          if (connectors.length > 1) return 'ambiguous';
          leg = connectors[0];
        }
        if (!leg) break;
        offset = 0;
      } else if (alignment(leg) < MIN_ALIGNMENT) {
        if (leg.reverse && alignment(leg.reverse) >= MIN_ALIGNMENT) {
          offset = leg.length - offset;
          leg = leg.reverse;
        } else {
          if (alignment(leg) < -0.25) break;
          // Một bước có thể bắt đầu ngay trước góc rẽ và kết thúc trên cạnh kế tiếp.
          const forwardDistance = leg.length - offset;
          const ends = [{ node: leg.to, distance: forwardDistance }];
          if (leg.reverse) ends.push({ node: leg.from, distance: offset });
          const turns = ends.filter(({ node, distance }) => distance < remaining && optionsFrom(node, leg.edge).length);
          if (turns.length > 1) return 'ambiguous';
          if (!turns.length) break;
          const turn = turns[0];
          remaining -= turn.distance;
          previous = leg.edge;
          next = { node: turn.node };
          continue;
        }
      }

      if (visited.has(leg)) break;
      visited.add(leg);
      const toEnd = leg.length - offset;
      if (remaining < toEnd) {
        next = { leg, offset: offset + remaining };
        remaining = 0;
      } else {
        next = { node: leg.to };
        previous = leg.edge;
        remaining -= toEnd;
      }
    }

    if (next === current) return 'unmatched';
    current = next;
    return 'moved';
  }

  return { point, step };
}
