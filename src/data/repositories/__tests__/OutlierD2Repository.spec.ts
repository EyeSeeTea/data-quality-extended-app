// @vitest-environment node
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { Outlier } from "$/domain/entities/Outlier";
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

    it("analyses nothing when the data elements to analyse are none", async () => {
        givenNoOutliers();

        const outliers = await whenExporting({ moduleId: "childHealth", dataElementIds: [] });

        expect(outliers).toEqual([]);
        expect(requestCount()).toEqual(0);
    });

    it("analyses the whole dataset when the data elements are not restricted", async () => {
        givenNoOutliers();

        await whenExporting({ moduleId: "childHealth", dataElementIds: undefined });

        expect(requested("ds")).toEqual(["childHealth"]);
        expect(requested("dx")).toEqual([]);
    });

    it("analyses hundreds of data elements in several requests, each of them once", async () => {
        givenAnOutlierPerRequestedDataElement();
        const requestedDataElements = dataElements(250);

        const outliers = await whenExporting({ dataElementIds: requestedDataElements });

        expect(analysedBy(outliers)).toEqual(requestedDataElements);
        expect(dataElementsPerRequest()).toEqual([100, 100, 50]);
    });

    it("returns each outlier with where and when it was found", async () => {
        givenTheServerFindsAnOutlier({
            de: "bcg",
            coc: "female",
            ou: "spain",
            pe: "202501",
            zScore: 4.2,
        });

        const outliers = await whenExporting({});

        expect(outliers).toEqual([
            {
                dataElementId: "bcg",
                categoryOptionId: "female",
                countryId: "spain",
                period: "202501",
                zScore: 4.2,
            },
        ]);
    });

    it("fails with the message given by the server", async () => {
        givenTheServerRejects("Data elements must be of a numeric value type");

        const result = whenExporting({ dataElementIds: ["remarks"] });

        await expect(result).rejects.toThrow("Data elements must be of a numeric value type");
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

function givenTheServerFindsAnOutlier(outlier: {
    de: string;
    coc: string;
    ou: string;
    pe: string;
    zScore: number;
}) {
    mockWebServer.addRequestHandlers([
        {
            method: "get",
            endpoint: "*/api/outlierDetection",
            httpStatusCode: 200,
            response: { outlierValues: [outlier] },
        },
    ]);
}

function givenTheServerRejects(message: string) {
    mockWebServer.addRequestHandlers([
        {
            method: "get",
            endpoint: "*/api/outlierDetection",
            httpStatusCode: 409,
            response: { message },
        },
    ]);
}

function givenAnOutlierPerRequestedDataElement() {
    mockWebServer.addRequestHandlers([
        {
            method: "get",
            endpoint: "*/api/outlierDetection",
            httpStatusCode: 200,
            response: request => ({
                outlierValues: request.url.searchParams
                    .getAll("dx")
                    .map(id => ({ de: id, pe: "202501", ou: "spain", coc: "default" })),
            }),
        },
    ]);
}

function whenExporting(options: Partial<OutlierOptions>) {
    const api = getD2APiFromInstance({ type: "local", url: "http://dhis2.test" });

    return new OutlierD2Repository(api)
        .export({
            moduleId: "dataset",
            dataElementIds: undefined,
            countryIds: ["country"],
            startDate: "2025",
            endDate: "2025",
            algorithm: "Z_SCORE",
            threshold: "3",
            ...options,
        })
        .toPromise();
}

function dataElements(count: number) {
    return Array.from({ length: count }, (_, index) => `dataElement${index}`);
}

function analysedBy(outliers: Outlier[]) {
    return outliers.map(outlier => outlier.dataElementId);
}

function requested(parameter: string) {
    return mockWebServer.allRequests[0]?.url.searchParams.getAll(parameter);
}

function dataElementsPerRequest() {
    return mockWebServer.allRequests.map(request => request.url.searchParams.getAll("dx").length);
}

function requestCount() {
    return mockWebServer.allRequests.length;
}
