import { describe, expect, it } from "vitest";
import { MetadataD2Repository } from "$/data/repositories/MetadataD2Repository";
import { D2Api } from "$/types/d2-api";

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
