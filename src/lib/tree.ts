/**
 * Immutable move-tree operations. No React, no store access.
 *
 * A tree is `MoveNode[]` (the root array = White's/first-ply options from the
 * startpos). A "node-id path" is an array of node ids from the root down to a
 * node; `[]` means the starting position (not a node). Every mutating op
 * returns a *new* array/object along the changed path while sharing every
 * untouched sibling subtree (structural sharing).
 */
import type { MoveNode, Opening, PresetLine, Variation } from '../types';

/** Deterministic node id from the SAN path ("e4|e5|Nf3" → stable string). Use this everywhere a node is created. */
export function nodeIdForPath(sanPath: string[]): string {
  return sanPath.join('|');
}

/** Walk a node-id path, returning the nodes visited. Throws if any id along the path is not found. */
function nodesAlongPath(tree: MoveNode[], path: string[]): MoveNode[] {
  const nodes: MoveNode[] = [];
  let level = tree;
  for (const id of path) {
    const node = level.find((n) => n.id === id);
    if (!node) throw new Error(`tree: invalid path, no node with id "${id}"`);
    nodes.push(node);
    level = node.children;
  }
  return nodes;
}

/**
 * Return a new tree with `updater` applied to the children array at `path`
 * ([] = the root array). Only the array/nodes along the path are recreated;
 * every sibling subtree is shared with the original tree.
 */
function updateChildrenAtPath(
  tree: MoveNode[],
  path: string[],
  updater: (children: MoveNode[]) => MoveNode[]
): MoveNode[] {
  if (path.length === 0) return updater(tree);
  const [headId, ...restPath] = path;
  return tree.map((node) =>
    node.id === headId ? { ...node, children: updateChildrenAtPath(node.children, restPath, updater) } : node
  );
}

/** Node at a node-id path, or null. [] → null (root is not a node). */
export function nodeAtPath(tree: MoveNode[], path: string[]): MoveNode | null {
  if (path.length === 0) return null;
  try {
    const nodes = nodesAlongPath(tree, path);
    return nodes[nodes.length - 1];
  } catch {
    return null;
  }
}

/** Children at a path ([] → the root array). */
export function childrenAtPath(tree: MoveNode[], path: string[]): MoveNode[] {
  if (path.length === 0) return tree;
  const node = nodeAtPath(tree, path);
  return node ? node.children : [];
}

/** SANs along a node-id path (throws if the path is invalid). */
export function sansAlongPath(tree: MoveNode[], path: string[]): string[] {
  return nodesAlongPath(tree, path).map((n) => n.san);
}

/** Annotations along a node-id path. */
export function annotationsAlongPath(tree: MoveNode[], path: string[]): (string | undefined)[] {
  return nodesAlongPath(tree, path).map((n) => n.annotation);
}

/** Add (or merge into existing child with the same SAN) a move after `path`. Returns the new tree and the path to the played node. */
export function addMove(
  tree: MoveNode[],
  path: string[],
  san: string
): { tree: MoveNode[]; path: string[] } {
  const children = childrenAtPath(tree, path);
  const existing = children.find((c) => c.san === san);
  if (existing) {
    return { tree, path: [...path, existing.id] };
  }

  const sansSoFar = path.length === 0 ? [] : sansAlongPath(tree, path);
  const newId = nodeIdForPath([...sansSoFar, san]);
  const newNode: MoveNode = { id: newId, san, children: [] };
  const newTree = updateChildrenAtPath(tree, path, (siblings) => [...siblings, newNode]);
  return { tree: newTree, path: [...path, newId] };
}

/** Replace the annotation on the node at `path` (empty string clears it). */
export function setAnnotation(tree: MoveNode[], path: string[], text: string): MoveNode[] {
  if (path.length === 0) return tree;
  const targetId = path[path.length - 1];
  const parentPath = path.slice(0, -1);
  return updateChildrenAtPath(tree, parentPath, (siblings) =>
    siblings.map((n) => (n.id === targetId ? { ...n, annotation: text === '' ? undefined : text } : n))
  );
}

/** Remove the node at `path` and its subtree. */
export function deleteAt(tree: MoveNode[], path: string[]): MoveNode[] {
  if (path.length === 0) return tree;
  const targetId = path[path.length - 1];
  const parentPath = path.slice(0, -1);
  return updateChildrenAtPath(tree, parentPath, (siblings) => siblings.filter((n) => n.id !== targetId));
}

/** Number of leaves (= number of variations). 0 for an empty tree. */
export function countVariations(tree: MoveNode[]): number {
  let count = 0;
  const walk = (nodes: MoveNode[]): void => {
    for (const node of nodes) {
      if (node.children.length === 0) count++;
      else walk(node.children);
    }
  };
  walk(tree);
  return count;
}

/** Merge flat lines into a tree (shared prefixes merge). Attaches lineName/eco to each line's leaf node and annotations to nodes along the path. */
export function linesToTree(lines: PresetLine[]): MoveNode[] {
  let tree: MoveNode[] = [];

  for (const line of lines) {
    let path: string[] = [];
    for (let i = 0; i < line.san.length; i++) {
      const result = addMove(tree, path, line.san[i]);
      tree = result.tree;
      path = result.path;

      const annotation = line.annotations?.[i];
      if (annotation !== undefined) {
        tree = setAnnotation(tree, path, annotation);
      }
    }

    if (path.length > 0) {
      const leafId = path[path.length - 1];
      const parentPath = path.slice(0, -1);
      tree = updateChildrenAtPath(tree, parentPath, (siblings) =>
        siblings.map((n) => (n.id === leafId ? { ...n, lineName: line.name, eco: line.eco } : n))
      );
    }
  }

  return tree;
}

/** DFS all root→leaf paths into Variation objects. Names: leaf.lineName ?? (single variation ? "Main line" : `Variation ${i + 1}`). */
export function enumerateVariations(opening: Opening): Variation[] {
  const variations: Variation[] = [];
  const isSingleVariation = countVariations(opening.tree) === 1;

  const sanPath: string[] = [];
  const idPath: string[] = [];
  const annotationPath: (string | undefined)[] = [];

  const walk = (nodes: MoveNode[]): void => {
    for (const node of nodes) {
      sanPath.push(node.san);
      idPath.push(node.id);
      annotationPath.push(node.annotation);

      if (node.children.length === 0) {
        variations.push({
          id: node.id,
          openingId: opening.id,
          name: node.lineName ?? (isSingleVariation ? 'Main line' : `Variation ${variations.length + 1}`),
          eco: node.eco,
          san: [...sanPath],
          nodeIds: [...idPath],
          annotations: [...annotationPath],
        });
      } else {
        walk(node.children);
      }

      sanPath.pop();
      idPath.pop();
      annotationPath.pop();
    }
  };

  walk(opening.tree);
  return variations;
}
