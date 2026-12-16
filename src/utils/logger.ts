const DEBUG = import.meta.env.DEV;

export const logger = {
	debug(...args: unknown[]): void {
		if (DEBUG) {
			console.log("[JobFlow]", ...args);
		}
	},

	warn(...args: unknown[]): void {
		console.warn("[JobFlow]", ...args);
	},
};
