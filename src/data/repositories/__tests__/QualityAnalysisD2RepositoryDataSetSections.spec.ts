// @vitest-environment node
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { QualityAnalysisD2Repository } from "$/data/repositories/QualityAnalysisD2Repository";
import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import {
    aStep,
    createReport,
    anOutliersStepRunWith,
} from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { MockWebServer } from "$/utils/tests/MockWebServer";
import { getD2APiFromInstance } from "$/utils/d2-api";

const mockWebServer = new MockWebServer();
const reportId = "report1";
const dataStoreUrl = `*/api/dataStore/data-quality/${reportId}`;

beforeAll(() => mockWebServer.start());
afterEach(() => mockWebServer.resetHandlers());
afterAll(() => mockWebServer.close());

describe("QualityAnalysisD2Repository dataset sections", () => {
    it("replaces the step statuses and selected sections and keeps the rest of the entry", async () => {
        givenASavedEntry({
            sections: [
                { id: "outliers", status: "pending" },
                { id: "validation", status: "pending" },
            ],
            dataSetSections: ["nutrition"],
            notes: "keep me",
        });

        await whenSaving(
            createReport({
                sections: [
                    aStep("outliers", "success"),
                    aStep("validation", "success_with_issues"),
                ],
                dataSetSections: ["immunization"],
            })
        );

        expect(await savedEntry()).toEqual({
            sections: [
                { id: "outliers", status: "success" },
                { id: "validation", status: "success_with_issues" },
            ],
            dataSetSections: ["immunization"],
            notes: "keep me",
        });
    });

    it("saves the selected sections of a report without a saved entry", async () => {
        givenNoSavedEntry();

        await whenSaving(
            createReport({ sections: [aStep("outliers")], dataSetSections: ["immunization"] })
        );

        expect(await savedEntry()).toEqual({
            sections: [{ id: "outliers", status: "pending" }],
            dataSetSections: ["immunization"],
        });
    });

    it("reads the saved sections when the report is reopened", async () => {
        givenASavedReport({ sections: [], dataSetSections: ["immunization"] });

        const report = await whenReopening();

        expect(report.dataSetSections).toEqual(["immunization"]);
    });

    it("reads no sections for a report saved without them", async () => {
        givenASavedReport({ sections: [] });

        const report = await whenReopening();

        expect(report.dataSetSections).toEqual([]);
    });
});

describe("QualityAnalysisD2Repository step parameters", () => {
    it("saves the parameters of each step with its status", async () => {
        givenNoSavedEntry();
        const report = createReport({
            sections: [
                anOutliersStepRunWith({
                    type: "OUTLIERS",
                    algorithm: "MOD_Z_SCORE",
                    threshold: "2",
                }),
            ],
        });

        await whenSaving(report);

        const entry = await savedEntry();
        expect(entry.sections).toEqual([
            {
                id: "outliers",
                status: "success",
                runParameters: { type: "OUTLIERS", algorithm: "MOD_Z_SCORE", threshold: "2" },
            },
        ]);
    });

    it("reads the saved parameters when the report is reopened", async () => {
        givenASavedReport({
            sections: [
                {
                    id: "outliers",
                    status: "success",
                    runParameters: { type: "OUTLIERS", algorithm: "MOD_Z_SCORE", threshold: "2" },
                },
            ],
        });

        const report = await whenReopening();

        expect(report.sections[0]?.runParameters).toEqual({
            type: "OUTLIERS",
            algorithm: "MOD_Z_SCORE",
            threshold: "2",
        });
    });

    it("reads no parameters for a step saved without them", async () => {
        givenASavedReport({ sections: [{ id: "outliers", status: "success" }] });

        const report = await whenReopening();

        expect(report.sections[0]?.status).toEqual("success");
        expect(report.sections[0]?.runParameters).toBeUndefined();
    });
});

function givenASavedReport(entry: object) {
    mockWebServer.addRequestHandlers([
        {
            method: "get",
            endpoint: "*/api/tracker/trackedEntities",
            httpStatusCode: 200,
            response: {
                instances: [
                    {
                        trackedEntity: reportId,
                        attributes: [
                            { attribute: "name", value: "Report" },
                            { attribute: "module", value: "childHealth" },
                            { attribute: "startDate", value: "2025" },
                            { attribute: "endDate", value: "2025" },
                        ],
                        enrollments: [{ enrollment: "enrollment1" }],
                    },
                ],
                pager: { page: 1, pageSize: 500, total: 1, pageCount: 1 },
            },
        },
        { method: "get", endpoint: dataStoreUrl, httpStatusCode: 200, response: entry },
    ]);
}

function givenASavedEntry(entry: object) {
    givenTrackerAcceptsTheReport();
    mockWebServer.addRequestHandlers([
        { method: "get", endpoint: dataStoreUrl, httpStatusCode: 200, response: entry },
        { method: "put", endpoint: dataStoreUrl, httpStatusCode: 200, response: { status: "OK" } },
    ]);
}

function givenNoSavedEntry() {
    givenTrackerAcceptsTheReport();
    mockWebServer.addRequestHandlers([
        { method: "get", endpoint: dataStoreUrl, httpStatusCode: 404, response: {} },
        { method: "put", endpoint: dataStoreUrl, httpStatusCode: 200, response: { status: "OK" } },
    ]);
}

function givenTrackerAcceptsTheReport() {
    mockWebServer.addRequestHandlers([
        {
            method: "get",
            endpoint: "*/api/tracker/trackedEntities",
            httpStatusCode: 200,
            response: { instances: [] },
        },
        {
            method: "post",
            endpoint: "*/api/tracker",
            httpStatusCode: 200,
            response: { status: "OK" },
        },
    ]);
}

function whenSaving(report: QualityAnalysis) {
    const api = getD2APiFromInstance({ type: "local", url: "http://dhis2.test" });
    return new QualityAnalysisD2Repository(api).save([report], createMetadata()).toPromise();
}

function whenReopening() {
    const api = getD2APiFromInstance({ type: "local", url: "http://dhis2.test" });
    return new QualityAnalysisD2Repository(api).getById(reportId, createMetadata()).toPromise();
}

async function savedEntry() {
    const request = mockWebServer.allRequests.find(
        request => request.raw.method === "PUT" && request.url.pathname.includes("dataStore")
    );
    return request?.raw.json();
}
