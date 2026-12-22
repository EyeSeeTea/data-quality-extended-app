import { MetadataItem } from "$/domain/entities/MetadataItem";

function ref(id: string) {
    return { id, name: id, code: id };
}

export function createMetadata(): MetadataItem {
    const emptyOptionSet = { ...ref("optionSet"), options: [] };

    return {
        trackedEntityTypes: { dataQuality: ref("dataQualityType") },
        organisationUnits: { global: ref("globalOrgUnit") },
        dataSets: [
            {
                ...ref("childHealth"),
                sections: [
                    {
                        id: "immunization",
                        name: "Immunization",
                        dataElements: [{ id: "bcg", isNumeric: true }],
                    },
                    {
                        id: "nutrition",
                        name: "Nutrition",
                        dataElements: [{ id: "weight", isNumeric: true }],
                    },
                ],
            },
        ],
        optionSets: { action: emptyOptionSet, status: emptyOptionSet },
        trackedEntityAttributes: {
            endDate: ref("endDate"),
            module: ref("module"),
            name: ref("name"),
            startDate: ref("startDate"),
            status: ref("status"),
            lastModification: ref("lastModification"),
            countries: ref("countries"),
            sequential: ref("sequential"),
        },
        dataElements: {
            issueNumber: ref("issueNumber"),
            azureUrl: ref("azureUrl"),
            period: ref("period"),
            country: ref("country"),
            dataElement: ref("dataElement"),
            categoryOption: ref("categoryOption"),
            description: ref("description"),
            followUp: ref("followUp"),
            status: ref("issueStatus"),
            action: ref("action"),
            actionDescription: ref("actionDescription"),
            contactEmails: ref("contactEmails"),
            comments: ref("comments"),
            correlative: ref("correlative"),
            sectionNumber: ref("sectionNumber"),
        },
        programs: {
            qualityIssues: {
                ...ref("qualityIssues"),
                programStages: [{ ...ref("outliers"), description: "", sortOrder: 1 }],
            },
        },
        userGroups: undefined,
    };
}
