// Liest Dialogdaten (JSON) und führt durch die Knoten.
// Knotenformat: { speaker, text, next | choices: [{ text, next }], setFlag }
export class DialogueManager {
  constructor(dialogueData, context = {}) {
    this.data = dialogueData || {};
    this.context = context; // z. B. { name: 'Lina' }
    this.current = null;
    this.tree = null;
  }

  start(id) {
    this.tree = this.data[id];
    if (!this.tree) {
      console.warn(`Dialog "${id}" nicht gefunden.`);
      return null;
    }
    this.flags = [];
    this.actions = [];
    return this.goTo(this.tree.start);
  }

  goTo(nodeId) {
    if (!nodeId || !this.tree.nodes[nodeId]) {
      this.current = null;
      return null;
    }
    const node = this.tree.nodes[nodeId];
    if (node.setFlag) this.flags.push(node.setFlag);
    if (node.action) this.actions.push(node.action);
    this.current = {
      id: nodeId,
      speaker: this.fill(node.speaker || ''),
      text: this.fill(node.text || ''),
      choices: (node.choices || []).map((c) => ({ text: this.fill(c.text), next: c.next })),
      next: node.next ?? null,
    };
    return this.current;
  }

  /** Weiter zum nächsten Knoten (nur ohne Auswahlmöglichkeiten). */
  advance() {
    if (!this.current || this.current.choices.length) return this.current;
    return this.goTo(this.current.next);
  }

  choose(index) {
    const choice = this.current && this.current.choices[index];
    if (!choice) return this.current;
    return this.goTo(choice.next);
  }

  fill(str) {
    return str.replace(/\{(\w+)\}/g, (_, key) => (this.context[key] ?? ''));
  }
}
