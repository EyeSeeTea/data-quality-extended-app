import { NamedCodeRef, NamedRef, Ref } from "./Ref";

export type DataSet = NamedCodeRef & {
    sections: DataSetSection[];
};

export type DataSetSection = NamedRef & {
    dataElements: DataSetDataElement[];
};

export type DataSetDataElement = Ref & {
    isNumeric: boolean;
};
