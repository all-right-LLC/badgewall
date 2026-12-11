import { describe, expect, it } from "vitest";
import { parseAddress } from "@/server/mail";

describe("parseAddress", () => {
	it("拆出名稱和信箱", () => {
		expect(parseAddress("Badgewall <noreply@badgewall.dev>")).toEqual({ email: "noreply@badgewall.dev", name: "Badgewall" });
		expect(parseAddress('"Bad Wall" <a@b.dev>')).toEqual({ email: "a@b.dev", name: "Bad Wall" });
		expect(parseAddress("noreply@badgewall.dev")).toBe("noreply@badgewall.dev");
	});
});
