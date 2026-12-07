import { Dropdown, Field, InfoLabel, Input, Option, type LabelProps } from '@fluentui/react-components';
import { DatabaseRegular, GlobeRegular } from '@fluentui/react-icons';
import { useSiteSelectorStyles } from '../../styles';
import type { DataModel, Site } from '../../types';

/** Props for {@link SiteSelector}. */
export interface SiteSelectorProps {
    /** The Power Pages sites to choose from. The Site dropdown is hidden when there are none. */
    sites: readonly Site[];
    /** The selected site, or `null`. */
    selectedSite: Site | null;
    /** Called with the id of the chosen site. */
    onSelect: (siteId: string) => void;
    /** The selected site's data model, shown read-only; `null` when it's unknown. */
    dataModel: DataModel | null;
    /** The Site field label. Defaults to "Site". */
    label?: string;
    /** The explanation in the Site label's info popover. Defaults to {@link SITE_SELECTOR_INFO}. */
    info?: string;
}

/** The default explanation in the Site label's info popover. */
export const SITE_SELECTOR_INFO =
    'The Power Pages sites in this environment. Portal languages and Content snippets show the selected site; the last selected site is remembered for this connection.';

/** The explanation in the Data Model label's info popover. */
export const DATA_MODEL_INFO =
    'The data model of the selected site, read from its site record (powerpagesite.datamodelversion): Enhanced uses the mspp_* tables, Standard the adx_* tables. Only Enhanced is supported for now. Read-only: it changes with the site.';

/** The data models with their labels. */
export const DATA_MODEL_OPTIONS: readonly { value: DataModel; label: string }[] = [
    { value: 'standard', label: 'Standard' },
    { value: 'enhanced', label: 'Enhanced' },
];

/**
 * The site row of the Portal details card: a dropdown of the environment's Power Pages sites (each with a globe
 * icon), then the selected site's data model (Standard, Enhanced or Unknown) in a read-only field. Both are labelled
 * with a Fluent UI `InfoLabel`. The Portal languages and Content snippets cards show the selected site.
 */
export function SiteSelector({ sites, selectedSite, onSelect, dataModel, label = 'Site', info = SITE_SELECTOR_INFO }: SiteSelectorProps) {
    const styles = useSiteSelectorStyles();
    const dataModelLabel = DATA_MODEL_OPTIONS.find((option) => option.value === dataModel)?.label ?? null;
    return (
        <div className={styles.row}>
            {sites.length > 0 && (
                <Field
                    label={{
                        children: (_: unknown, slotProps: LabelProps) => (
                            <InfoLabel {...slotProps} info={info}>
                                {label}
                            </InfoLabel>
                        ),
                    }}
                    className={styles.field}
                >
                    <Dropdown
                        placeholder="Select a site"
                        value={selectedSite?.name ?? ''}
                        selectedOptions={selectedSite ? [selectedSite.id] : []}
                        // The selected site with a globe icon; the plain placeholder when nothing is selected.
                        button={
                            selectedSite
                                ? {
                                      children: (
                                          <span className={styles.value}>
                                              <GlobeRegular className={styles.icon} aria-hidden="true" />
                                              <span className={styles.text}>{selectedSite.name}</span>
                                          </span>
                                      ),
                                  }
                                : undefined
                        }
                        onOptionSelect={(_e, data) => {
                            if (data.optionValue && data.optionValue !== selectedSite?.id) onSelect(data.optionValue);
                        }}
                    >
                        {sites.map((candidate) => (
                            <Option key={candidate.id} value={candidate.id} text={candidate.name}>
                                <span className={styles.value}>
                                    <GlobeRegular className={styles.icon} aria-hidden="true" />
                                    <span className={styles.text}>{candidate.name}</span>
                                </span>
                            </Option>
                        ))}
                    </Dropdown>
                </Field>
            )}
            <Field
                label={{
                    children: (_: unknown, slotProps: LabelProps) => (
                        <InfoLabel {...slotProps} info={DATA_MODEL_INFO}>
                            Data Model
                        </InfoLabel>
                    ),
                }}
                className={styles.dataModelField}
            >
                {/* Read-only: the data model comes from the selected site. */}
                <Input
                    appearance="filled-darker"
                    readOnly
                    value={selectedSite ? (dataModelLabel ?? 'Unknown') : ''}
                    placeholder="Select a site"
                    contentBefore={<DatabaseRegular className={styles.icon} aria-hidden="true" />}
                />
            </Field>
        </div>
    );
}
