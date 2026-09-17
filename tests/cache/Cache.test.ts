import { describe, expect, it, jest } from "@jest/globals";
import { TTLCache } from "@isaacs/ttlcache";
import { CACHE_MAP_KEY, Cache } from "../../src/cache/index.js";

describe("Cache", () => {
	it("preserves a typed result when a decorated data method is called internally", async () => {
		class Client {
			readonly [CACHE_MAP_KEY] = new TTLCache<string, unknown>({ ttl: 60_000, max: 10 });
			private source = "original";

			updateSource(value: string): void {
				this.source = value;
			}

			fetchEntry(id: string): Promise<string> {
				return this.fetchData(id);
			}

			@Cache({
				key: (id: string) => `/entries/${id}`,
				unless: (result: unknown) => result === null,
			})
			private async fetchData(_id: string): Promise<string> {
				return this.source;
			}
		}

		const client = new Client();
		await expect(client.fetchEntry("first")).resolves.toBe("original");
		client.updateSource("updated");
		await expect(client.fetchEntry("first")).resolves.toBe("original");
		await expect(client.fetchEntry("second")).resolves.toBe("updated");
	});

	it("propagates a rejection and allows the next successful call to be cached", async () => {
		class Client {
			readonly [CACHE_MAP_KEY] = new TTLCache<string, unknown>({ ttl: 60_000, max: 10 });

			@Cache({ key: "/entries/1", unless: (result: string) => result === "" })
			async fetchEntry(value: string | Error): Promise<string> {
				if (value instanceof Error) throw value;
				return value;
			}
		}

		const client = new Client();
		const failure = new Error("unavailable");
		await expect(client.fetchEntry(failure)).rejects.toBe(failure);
		await expect(client.fetchEntry("recovered")).resolves.toBe("recovered");
		await expect(client.fetchEntry("updated")).resolves.toBe("recovered");
	});

	it("respects the client's expiry without prolonging it on hits", async () => {
		const clock = jest.spyOn(performance, "now").mockReturnValue(1_000);
		try {
			class Client {
				readonly [CACHE_MAP_KEY] = new TTLCache<string, unknown>({
					ttl: 100,
					max: 10,
					checkAgeOnGet: true,
					updateAgeOnGet: false,
				});

				@Cache({ key: "/entries/1", unless: (result: string) => result === "" })
				async fetchEntry(value: string): Promise<string> {
					return value;
				}
			}

			const client = new Client();
			await expect(client.fetchEntry("original")).resolves.toBe("original");
			clock.mockReturnValue(1_050);
			await expect(client.fetchEntry("updated")).resolves.toBe("original");
			clock.mockReturnValue(1_101);
			await expect(client.fetchEntry("updated")).resolves.toBe("updated");
		} finally {
			clock.mockRestore();
		}
	});

	it("does not let an undefined result evict a cached entry", async () => {
		class Client {
			readonly [CACHE_MAP_KEY] = new TTLCache<string, unknown>({ ttl: 60_000, max: 1 });

			@Cache({
				key: (id: string, _value: string | undefined) => `/entries/${id}`,
				unless: (_result: string | undefined) => false,
			})
			async fetchEntry(_id: string, value: string | undefined): Promise<string | undefined> {
				return value;
			}
		}

		const client = new Client();
		await expect(client.fetchEntry("first", "original")).resolves.toBe("original");
		await expect(client.fetchEntry("missing", undefined)).resolves.toBeUndefined();
		await expect(client.fetchEntry("first", "updated")).resolves.toBe("original");
	});

	it("keeps mutations of miss and hit results out of subsequent reads", async () => {
		class Client {
			readonly [CACHE_MAP_KEY] = new TTLCache<string, unknown>({ ttl: 60_000, max: 10 });

			@Cache({ key: "/entries/1", unless: (_result: { fields: { name: string } }) => false })
			async fetchEntry(): Promise<{ fields: { name: string } }> {
				return { fields: { name: "original" } };
			}
		}

		const client = new Client();
		const first = await client.fetchEntry();
		first.fields.name = "changed after miss";
		const second = await client.fetchEntry();
		expect(second.fields.name).toBe("original");
		second.fields.name = "changed after hit";
		await expect(client.fetchEntry()).resolves.toEqual({ fields: { name: "original" } });
	});

	it("shares results only between receivers explicitly given the same cache", async () => {
		class Reader {
			readonly [CACHE_MAP_KEY]: TTLCache<string, unknown>;

			constructor(cache: TTLCache<string, unknown>, private readonly source: string) {
				this[CACHE_MAP_KEY] = cache;
			}

			@Cache({
				key: "/entries/1",
				unless: (result: string) => result === "",
			})
			async fetchEntry(): Promise<string> {
				return this.source;
			}
		}

		const firstCache = new TTLCache<string, unknown>({ ttl: 60_000, max: 10 });
		const secondCache = new TTLCache<string, unknown>({ ttl: 60_000, max: 10 });
		await expect(new Reader(firstCache, "first client").fetchEntry()).resolves.toBe("first client");
		await expect(new Reader(firstCache, "updated").fetchEntry()).resolves.toBe("first client");
		await expect(new Reader(secondCache, "second client").fetchEntry()).resolves.toBe("second client");
	});

	it("returns excluded results without storing them", async () => {
		class Client {
			readonly [CACHE_MAP_KEY] = new TTLCache<string, unknown>({ ttl: 60_000, max: 10 });

			@Cache({ key: "/entries/1", unless: (result: number) => result === -1 })
			async fetchEntry(value: number): Promise<number> {
				return value;
			}
		}

		const client = new Client();
		await expect(client.fetchEntry(-1)).resolves.toBe(-1);
		await expect(client.fetchEntry(0)).resolves.toBe(0);
		await expect(client.fetchEntry(42)).resolves.toBe(0);
	});

	it("executes normally without evaluating cache rules when no store is configured", async () => {
		class Client {
			@Cache({
				key(_value: string) { throw new Error("caching is disabled"); },
				unless(_result: string) { throw new Error("caching is disabled"); },
			})
			async fetchEntry(value: string): Promise<string> {
				return value;
			}
		}

		const client = new Client();
		await expect(client.fetchEntry("first")).resolves.toBe("first");
		await expect(client.fetchEntry("second")).resolves.toBe("second");
	});

	it("keeps URL paths and query parameters separate using the receiver's key function", async () => {
		class Client {
			readonly [CACHE_MAP_KEY] = new TTLCache<string, unknown>({ ttl: 60_000, max: 10 });
			readonly baseUrl = "https://example.test";
			private source = "original";

			updateSource(value: string): void {
				this.source = value;
			}

			@Cache({
				key(this: Client, id: string, offset: number) {
					return `${this.baseUrl}/entries/${id}?offset=${offset}`;
				},
				unless: (result: string) => result === "",
			})
			async fetchEntry(_id: string, _offset: number): Promise<string> {
				return this.source;
			}
		}

		const client = new Client();
		await expect(client.fetchEntry("first", 0)).resolves.toBe("original");
		client.updateSource("updated");
		await expect(client.fetchEntry("first", 0)).resolves.toBe("original");
		await expect(client.fetchEntry("first", 1)).resolves.toBe("updated");
		await expect(client.fetchEntry("second", 0)).resolves.toBe("updated");
	});

	it("reuses a successful result for a configured client", async () => {
		class Client {
			readonly [CACHE_MAP_KEY] = new TTLCache<string, unknown>({ ttl: 60_000, max: 10 });
			private source = "original";

			updateSource(value: string): void {
				this.source = value;
			}

			@Cache({ key: "/entries/1", unless: (result: string) => result === "" })
			async fetchEntry(): Promise<string> {
				return this.source;
			}
		}

		const client = new Client();
		await expect(client.fetchEntry()).resolves.toBe("original");
		client.updateSource("updated");
		await expect(client.fetchEntry()).resolves.toBe("original");
	});
});
