import { describe, expect, it, vi } from "vitest";
import { OutlierD2Repository } from "$/data/repositories/OutlierD2Repository";
import { D2Api } from "$/types/d2-api";

const options = {
    moduleId: "dataset-id",
    countryIds: ["org-unit-id"],
    startDate: "2025",
    endDate: "2025",
    algorithm: "Z_SCORE",
    threshold: "3",
};

describe("OutlierD2Repository", () => {
    it.each([
        ["2025", "2025", "2025-01-01", "2025-12-31"],
        ["2025-03-01", "2025-09-30", "2025-03-01", "2025-09-30"],
    ])("sends the expected date range", async (startDate, endDate, expectedStart, expectedEnd) => {
        const request = vi.fn(() => ({
            getData: () => Promise.resolve({ outlierValues: [] }),
            cancel: () => {},
        }));
        const repository = new OutlierD2Repository({ request } as unknown as D2Api);

        expect(await repository.export({ ...options, startDate, endDate }).toPromise()).toEqual([]);
        expect(request).toHaveBeenCalledWith({
            method: "get",
            url: "/outlierDetection",
            params: {
                ds: "dataset-id",
                ou: ["org-unit-id"],
                startDate: expectedStart,
                endDate: expectedEnd,
                algorithm: "Z_SCORE",
                threshold: "3",
            },
        });
    });
});
