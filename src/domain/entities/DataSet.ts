import _ from "./generic/Collection";
import { Maybe } from "$/utils/ts-utils";
import { Id, NamedCodeRef, NamedRef, Ref } from "./Ref";

export type DataSet = NamedCodeRef & {
    sections: DataSetSection[];
};

export type DataSetSection = NamedRef & {
    dataElements: DataSetDataElement[];
};

export type DataSetDataElement = Ref & {
    isNumeric: boolean;
};

/*
 * Numeric data elements covered by a selection of sections, the only ones outliers can analyse.
 * `undefined` means no selection, so the whole dataset is covered.
 * An empty list means that the selected sections have no numeric data elements.
 */
export function getSelectedDataElementIds(dataSet: Maybe<DataSet>, sectionIds: Id[]): Maybe<Id[]> {
    if (sectionIds.length === 0) return undefined;

    const selectedSections =
        dataSet?.sections.filter(section => sectionIds.includes(section.id)) ?? [];

    return _(selectedSections)
        .flatMap(section => _(section.dataElements))
        .filter(dataElement => dataElement.isNumeric)
        .map(dataElement => dataElement.id)
        .uniq()
        .value();
}
