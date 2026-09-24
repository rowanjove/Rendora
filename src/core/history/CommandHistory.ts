import { Command } from '../types';

export class CommandHistory {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];
  private maxHistory: number = 100;
  private listeners: Set<() => void> = new Set();
  private isExecuting: boolean = false;

  constructor(maxHistory = 100) {
    this.maxHistory = maxHistory;
  }

  public async pushAndExecute(command: Command): Promise<void> {
    if (this.isExecuting) return;
    this.isExecuting = true;

    try {
      await command.execute();
      this.undoStack.push(command);
      // 清空 redo 栈
      this.redoStack = [];

      if (this.undoStack.length > this.maxHistory) {
        this.undoStack.shift();
      }

      this.notify();
    } catch (err) {
      console.error(`Failed to execute command ${command.name}:`, err);
    } finally {
      this.isExecuting = false;
    }
  }

  public async undo(): Promise<void> {
    if (!this.canUndo() || this.isExecuting) return;
    this.isExecuting = true;

    const command = this.undoStack.pop();
    if (command) {
      try {
        await command.undo();
        this.redoStack.push(command);
        this.notify();
      } catch (err) {
        console.error(`Failed to undo command ${command.name}:`, err);
      } finally {
        this.isExecuting = false;
      }
    } else {
      this.isExecuting = false;
    }
  }

  public async redo(): Promise<void> {
    if (!this.canRedo() || this.isExecuting) return;
    this.isExecuting = true;

    const command = this.redoStack.pop();
    if (command) {
      try {
        await command.redo();
        this.undoStack.push(command);
        this.notify();
      } catch (err) {
        console.error(`Failed to redo command ${command.name}:`, err);
      } finally {
        this.isExecuting = false;
      }
    } else {
      this.isExecuting = false;
    }
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  public canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  public getUndoStack(): Command[] {
    return [...this.undoStack];
  }

  public getRedoStack(): Command[] {
    return [...this.redoStack];
  }

  public getAllCommands(): { command: Command; isPast: boolean; index: number }[] {
    const past = this.undoStack.map((cmd, idx) => ({ command: cmd, isPast: true, index: idx }));
    const future = this.redoStack.slice().reverse().map((cmd, idx) => ({
      command: cmd,
      isPast: false,
      index: this.undoStack.length + idx,
    }));
    return [...past, ...future];
  }

  public async jumpToIndex(targetIndex: number): Promise<void> {
    const currentIndex = this.undoStack.length - 1;
    if (targetIndex === currentIndex) return;

    if (targetIndex < currentIndex) {
      const steps = currentIndex - targetIndex;
      for (let i = 0; i < steps; i++) {
        await this.undo();
      }
    } else {
      const steps = targetIndex - currentIndex;
      for (let i = 0; i < steps; i++) {
        await this.redo();
      }
    }
  }

  public clear(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch (e) {
        console.error('Error in CommandHistory listener:', e);
      }
    }
  }
}
