import { NamedCodeRef, NamedRef, Ref } from "./Ref";

export type DataSet = NamedCodeRef & {
    sections: DataSetSection[];
};

export type DataSetSection = NamedRef & {
    dataElements: Ref[];
};
