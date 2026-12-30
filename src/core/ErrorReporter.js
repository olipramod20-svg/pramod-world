export class ErrorReporter {
  constructor(eventBus = null) {
    this.eventBus = eventBus;
    this.errors = [];
    this.maxErrors = 50;
  }

  report(error, context = 'unknown') {
    const record = {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : null,
      context,
      timestamp: Date.now()
    };

    this.errors.push(record);

    if (this.errors.length > this.maxErrors) {
      this.errors.shift();
    }

    console.error(`[PRAMOD WORLD] ${context}:`, error);
    this.eventBus?.emit('engine:error', record);

    return record;
  }

  getRecent(limit = 10) {
    return this.errors.slice(-limit);
  }

  clear() {
    this.errors.length = 0;
  }
}