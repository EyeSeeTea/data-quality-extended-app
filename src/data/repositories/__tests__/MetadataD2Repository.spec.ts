// @vitest-environment node
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { MetadataD2Repository } from "$/data/repositories/MetadataD2Repository";
import { MetadataItem } from "$/domain/entities/MetadataItem";
import { D2Api } from "$/types/d2-api";
import { getD2APiFromInstance } from "$/utils/d2-api";
import { MockWebServer } from "$/utils/tests/MockWebServer";

const codes = {
    trackedEntityTypes: { dataQuality: "QUALITY" },
    dataSets: [],
    trackedEntityAttributes: {},
    optionSets: {},
    dataElements: {},
    programs: {},
};

function repository(trackedEntityTypes: object[]) {
    const response = {
        trackedEntityTypes,
        dataSets: [],
        trackedEntityAttributes: [],
        optionSets: [],
        dataElements: [],
        programs: [],
        userGroups: [],
        system: { id: null },
    };
    const api = {
        metadata: { get: () => ({ getData: () => Promise.resolve(response), cancel: () => {} }) },
    } as unknown as D2Api;
    return new MetadataD2Repository(api);
}

describe("metadata indexing", () => {
    it("indexes requested collections when the response contains system metadata", async () => {
        const item = { id: "type-id", name: "QUALITY", code: "QUALITY" };
        const result = await repository([item])
            ["getIndexedMetadata"](codes as never)
            .toPromise();
        expect(result.trackedEntityTypes.dataQuality).toEqual(item);
        expect(Object.keys(result)).not.toContain("system");
    });

    it("rejects a missing required metadata reference", async () => {
        await expect(
            repository([])
                ["getIndexedMetadata"](codes as never)
                .toPromise()
        ).rejects.toThrow('Metadata object not found: trackedEntityTypes.code/name="QUALITY"');
    });
});

const mockWebServer = new MockWebServer();

describe("MetadataD2Repository.get", () => {
    beforeAll(() => mockWebServer.start());
    afterEach(() => mockWebServer.resetHandlers());
    afterAll(() => mockWebServer.close());

    it("returns each dataset with its sections in their order", async () => {
        givenAProgramWithADataSet({
            sections: [
                { id: "nutrition", displayName: "Nutrition", sortOrder: 2, dataElements: {} },
                { id: "immunization", displayName: "Immunization", sortOrder: 1, dataElements: {} },
            ],
        });

        const metadata = await whenGettingTheMetadata();

        expect(metadata.dataSets).toEqual([
            {
                id: "childHealth",
                name: "Child Health",
                code: "CH",
                sections: [
                    { id: "immunization", name: "Immunization", dataElements: [] },
                    { id: "nutrition", name: "Nutrition", dataElements: [] },
                ],
            },
        ]);
    });

    /* The fake server answers the same whatever is asked, so the request is checked on its own */
    it("asks for the sections of each dataset, their order and their value types", async () => {
        givenAProgramWithADataSet({ sections: [] });

        await whenGettingTheMetadata();

        expect(requestedDataSetFields()).toContain(
            "sections[dataElements[id,valueType],displayName,id,sortOrder]"
        );
    });

    it.each([
        { valueType: "NUMBER", isNumeric: true },
        { valueType: "UNIT_INTERVAL", isNumeric: true },
        { valueType: "PERCENTAGE", isNumeric: true },
        { valueType: "INTEGER", isNumeric: true },
        { valueType: "INTEGER_POSITIVE", isNumeric: true },
        { valueType: "INTEGER_NEGATIVE", isNumeric: true },
        { valueType: "INTEGER_ZERO_OR_POSITIVE", isNumeric: true },
        { valueType: "TEXT", isNumeric: false },
        { valueType: "LONG_TEXT", isNumeric: false },
        { valueType: "BOOLEAN", isNumeric: false },
        { valueType: "DATE", isNumeric: false },
    ])(
        "tells whether a $valueType data element is numeric: $isNumeric",
        async ({ valueType, isNumeric }) => {
            givenADataElement({ id: "bcg", valueType });

            const metadata = await whenGettingTheMetadata();

            expect(dataElementsOfFirstSection(metadata)).toEqual([{ id: "bcg", isNumeric }]);
        }
    );
});

type D2Section = {
    id: string;
    displayName: string;
    sortOrder: number;
    dataElements: Record<string, string>;
};

function givenAProgramWithADataSet(dataSet: { sections: D2Section[] }) {
    const programCodes = {
        ...codes,
        dataSets: ["CH"],
        trackedEntityTypes: {},
    };
    const d2DataSet = {
        id: "childHealth",
        name: "Child Health",
        code: "CH",
        sections: dataSet.sections.map(section => ({
            ...section,
            dataElements: Object.entries(section.dataElements).map(([id, valueType]) => ({
                id,
                valueType,
            })),
        })),
    };

    mockWebServer.addRequestHandlers([
        {
            method: "get",
            endpoint: "*/api/dataStore/data-quality/programs-TEST",
            httpStatusCode: 200,
            response: programCodes,
        },
        {
            method: "get",
            endpoint: "*/api/dataStore/data-quality/steps-TEST",
            httpStatusCode: 200,
            response: [],
        },
        {
            method: "get",
            endpoint: "*/api/organisationUnits",
            httpStatusCode: 200,
            response: { organisationUnits: [{ id: "global", name: "Global", code: "GLOBAL" }] },
        },
        {
            method: "get",
            endpoint: "*/api/metadata",
            httpStatusCode: 200,
            response: { dataSets: [d2DataSet] },
        },
    ]);
}

function givenADataElement(dataElement: { id: string; valueType: string }) {
    givenAProgramWithADataSet({
        sections: [
            {
                id: "immunization",
                displayName: "Immunization",
                sortOrder: 1,
                dataElements: { [dataElement.id]: dataElement.valueType },
            },
        ],
    });
}

function whenGettingTheMetadata() {
    const api = getD2APiFromInstance({ type: "local", url: "http://dhis2.test" });
    return new MetadataD2Repository(api).get("TEST").toPromise();
}

function requestedDataSetFields() {
    const request = mockWebServer.allRequests.find(request =>
        request.url.pathname.endsWith("/api/metadata")
    );
    return request?.url.searchParams.get("dataSets:fields");
}

function dataElementsOfFirstSection(metadata: MetadataItem) {
    return metadata.dataSets[0]?.sections[0]?.dataElements;
}
