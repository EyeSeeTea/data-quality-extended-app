import React from "react";
import { Button, TextField } from "@material-ui/core";
import { Dropdown, OrgUnitsSelector } from "@eyeseetea/d2-ui-components";

import i18n from "$/utils/i18n";
import { useAppContext } from "$/webapp/contexts/app-context";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import { Maybe } from "$/utils/ts-utils";
import { periods } from "$/webapp/components/analysis-filter/AnalysisFilter";
import { Id } from "$/domain/entities/Ref";
import _ from "$/domain/entities/generic/Collection";
import styled from "styled-components";
import { getDefaultModules } from "$/data/common/D2Module";
import { Alert } from "@material-ui/lab";
import { ORG_UNIT_LEVELS, ORG_UNIT_SELECTABLE_LEVELS } from "$/webapp/utils/form";
import { useMetadataItemContext } from "$/webapp/contexts/metadata-item-context";
import { useCountriesByIds } from "$/webapp/hooks/useCountriesByIds";
import { SelectMultiCheckboxes } from "$/webapp/components/selectmulti-checkboxes/SelectMultiCheckboxes";

export function getIdFromCountriesPaths(paths: string[]): string[] {
    return _(paths)
        .map(path => {
            return _(path.split("/")).last() || undefined;
        })
        .compact()
        .value();
}

export const ConfigurationForm: React.FC<ConfigurationFormProps> = React.memo(props => {
    const { initialData, onSave, updateCountry } = props;
    const { api, currentUser } = useAppContext();
    const { metadataItem } = useMetadataItemContext();
    const { countries } = useCountriesByIds(initialData.countriesAnalysis);
    const [formData, setFormData] = React.useState<QualityAnalysis>(() => {
        return initialData;
    });
    const [selectedOrgUnits, setSelectedOrgUnits] = React.useState<Id[]>([]);
    const inputRef = React.useRef<HTMLInputElement>();

    React.useEffect(() => {
        if (countries && countries.length > 0) {
            setSelectedOrgUnits(countries.map(country => country.path));
        }
    }, [countries]);

    const modules = getDefaultModules(metadataItem);
    const moduleItems = modules.map(module => ({ value: module.id, text: module.name }));
    const dataSet = metadataItem.dataSets.find(dataSet => dataSet.id === formData.module.id);
    const sectionItems =
        dataSet?.sections.map(section => ({ value: section.id, text: section.name })) ?? [];

    const onFormSubmit = React.useCallback(
        (e: React.FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            if (!formData) return undefined;
            if (!inputRef.current?.value) return undefined;
            if (formData) {
                const newValue = QualityAnalysis.build({
                    ...formData,
                    name: inputRef.current.value,
                    countriesAnalysis: getIdFromCountriesPaths(selectedOrgUnits),
                }).get();
                onSave(newValue);
            }
        },
        [formData, onSave, selectedOrgUnits]
    );

    const onChangeModule = (value: Maybe<string>) => {
        const selectedModule = modules.find(module => module.id === value);
        if (selectedModule) {
            setFormData(prev => prev.changeModule(selectedModule));
        }
    };

    const onChangePeriod = (value: Maybe<string>, attributeName: string) => {
        if (!value) return false;
        setFormData(prev => {
            return QualityAnalysis.build({ ...prev, [attributeName]: value }).get();
        });
    };

    const onSectionsChange = (dataSetSections: Id[]) => {
        setFormData(prev => QualityAnalysis.build({ ...prev, dataSetSections }).get());
    };

    const onOrgUnitsChange = (value: Id[]) => {
        setSelectedOrgUnits(value);
        updateCountry(value.length > 0);
    };

    const disableSave = QualityAnalysis.hasExecutedSections(formData);
    const selectorClass = disableSave ? "config-form-selector disabled" : "config-form-selector";

    return (
        <Form onSubmit={onFormSubmit}>
            {selectedOrgUnits.length === 0 && (
                <AlertContainer>
                    <Alert severity="error">
                        {i18n.t("Select at least one organisation unit")}
                    </Alert>
                </AlertContainer>
            )}

            <FormControlsContainer>
                <StyledTextField
                    inputRef={inputRef}
                    name="name"
                    label={i18n.t("Name")}
                    defaultValue={formData?.name}
                />
                <DropdownWrapper>
                    <Dropdown
                        className={selectorClass}
                        hideEmpty
                        items={moduleItems}
                        onChange={onChangeModule}
                        value={formData?.module.id}
                        label={i18n.t("Module")}
                    />

                    <Dropdown
                        className={selectorClass}
                        hideEmpty
                        items={periods}
                        onChange={value => onChangePeriod(value, "startDate")}
                        value={formData?.startDate}
                        label={i18n.t("Start Date")}
                    />

                    <Dropdown
                        className={selectorClass}
                        hideEmpty
                        items={periods}
                        onChange={value => onChangePeriod(value, "endDate")}
                        value={formData?.endDate}
                        label={i18n.t("End Date")}
                    />

                    {sectionItems.length > 0 && (
                        <SectionsDropdown
                            className={selectorClass}
                            options={sectionItems}
                            onChange={onSectionsChange}
                            value={formData.dataSetSections}
                            label={i18n.t("Dataset sections")}
                            disabled={disableSave}
                        />
                    )}
                </DropdownWrapper>
            </FormControlsContainer>

            <OrgUnitContainer $disabled={disableSave}>
                <OrgUnitsSelector
                    api={api}
                    onChange={onOrgUnitsChange}
                    selected={selectedOrgUnits}
                    levels={ORG_UNIT_LEVELS}
                    selectableLevels={ORG_UNIT_SELECTABLE_LEVELS}
                    rootIds={currentUser.countries.map(country => country.id)}
                    withElevation={false}
                />
            </OrgUnitContainer>

            <ActionsContainer>
                <Button type="submit" variant="contained" color="primary">
                    {i18n.t("Save Config Analysis")}
                </Button>
            </ActionsContainer>
        </Form>
    );
});

type ConfigurationFormProps = {
    initialData: QualityAnalysis;
    onSave: (data: QualityAnalysis) => void;
    updateCountry: React.Dispatch<React.SetStateAction<boolean>>;
};

const Form = styled.form``;

const FormControlsContainer = styled.div`
    display: flex;
    gap: 1.5rem;
    width: 100%;
    align-items: center;
    justify-content: space-between;
    margin-block-end: 1.25rem;
    flex-wrap: wrap;
`;

const DropdownWrapper = styled.div`
    display: flex;
    gap: 1rem;
`;

/* Matches the theme that the d2-ui-components dropdowns apply to themselves */
const SectionsDropdown = styled(SelectMultiCheckboxes)`
    min-width: 14rem;

    /* The label stays above the field, also when nothing is selected */
    && > label {
        margin-left: 10px;
        transform: translate(0, 1.5px) scale(0.75);
    }

    && > label.Mui-focused {
        color: #aaaaaa;
    }

    && > div {
        margin-top: 8px;
        margin-left: 10px;
        color: #565656;
    }

    && > div::before {
        border-bottom: 1px solid #bdbdbd;
    }

    && > div > svg {
        color: rgba(0, 0, 0, 0.54);
    }

    &&& > div:hover::before {
        border-bottom: 1px solid #bdbdbd;
    }

    && > div::after {
        border-bottom-color: #00bcd4;
    }
`;

const StyledTextField = styled(TextField)`
    width: 40%;
    margin-inline-end: 1rem;
`;

const OrgUnitContainer = styled.div<{ $disabled?: boolean }>`
    pointer-events: ${props => (props.$disabled ? "none" : "auto")};
    opacity: ${props => (props.$disabled ? "0.7" : "1")};
`;

const ActionsContainer = styled.div`
    text-align: right;
`;

const AlertContainer = styled.div`
    margin-block: 1em;
`;
