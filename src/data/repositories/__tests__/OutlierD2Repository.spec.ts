// @vitest-environment node
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { OutlierD2Repository } from "$/data/repositories/OutlierD2Repository";
import { OutlierOptions } from "$/domain/repositories/OutlierRepository";
import { getD2APiFromInstance } from "$/utils/d2-api";
import { MockWebServer } from "$/utils/tests/MockWebServer";

const mockWebServer = new MockWebServer();

describe("OutlierD2Repository", () => {
    beforeAll(() => mockWebServer.start());
    afterEach(() => mockWebServer.resetHandlers());
    afterAll(() => mockWebServer.close());

    it("analyses the given countries with the chosen algorithm and threshold", async () => {
        givenNoOutliers();

        await whenExporting({ countryIds: ["spain"], algorithm: "MIN_MAX", threshold: "2.5" });

        expect(requested("ou")).toEqual(["spain"]);
        expect(requested("algorithm")).toEqual(["MIN_MAX"]);
        expect(requested("threshold")).toEqual(["2.5"]);
    });

    it("analyses whole years when the report dates are only years", async () => {
        givenNoOutliers();

        await whenExporting({ startDate: "2024", endDate: "2025" });

        expect(requested("startDate")).toEqual(["2024-01-01"]);
        expect(requested("endDate")).toEqual(["2025-12-31"]);
    });

    it("keeps the report dates when they are full dates", async () => {
        givenNoOutliers();

        await whenExporting({ startDate: "2025-03-01", endDate: "2025-09-30" });

        expect(requested("startDate")).toEqual(["2025-03-01"]);
        expect(requested("endDate")).toEqual(["2025-09-30"]);
    });

    it("analyses the given data elements instead of the whole dataset", async () => {
        givenNoOutliers();

        await whenExporting({ moduleId: "childHealth", dataElementIds: ["bcg", "measles"] });

        expect(requested("dx")).toEqual(["bcg", "measles"]);
        expect(requested("ds")).toEqual([]);
    });

    it("analyses the whole dataset when no data elements are given", async () => {
        givenNoOutliers();

        await whenExporting({ moduleId: "childHealth", dataElementIds: [] });

        expect(requested("ds")).toEqual(["childHealth"]);
        expect(requested("dx")).toEqual([]);
    });
});

function givenNoOutliers() {
    mockWebServer.addRequestHandlers([
        {
            method: "get",
            endpoint: "*/api/outlierDetection",
            httpStatusCode: 200,
            response: { outlierValues: [] },
        },
    ]);
}

function whenExporting(options: Partial<OutlierOptions>) {
    const api = getD2APiFromInstance({ type: "local", url: "http://dhis2.test" });

    return new OutlierD2Repository(api)
        .export({
            moduleId: "dataset",
            dataElementIds: [],
            countryIds: ["country"],
            startDate: "2025",
            endDate: "2025",
            algorithm: "Z_SCORE",
            threshold: "3",
            ...options,
        })
        .toPromise();
}

function requested(parameter: string) {
    return mockWebServer.allRequests[0]?.url.searchParams.getAll(parameter);
}
