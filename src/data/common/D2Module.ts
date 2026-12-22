import { MetadataItem } from "$/domain/entities/MetadataItem";
import { Module } from "$/domain/entities/Module";

export function getDefaultModules(metadata: MetadataItem): Module[] {
    return metadata.dataSets.map(dataSet => ({
        id: dataSet.id,
        name: dataSet.name,
        code: dataSet.code,
        dataElements: [],
        disaggregations: [],
    }));
}
