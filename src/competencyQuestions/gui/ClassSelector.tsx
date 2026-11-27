import type {Ontology} from "../../ontology/Ontology.ts";
import Selector from "./Selector.tsx";
import type {Entity} from "../../ontology/types/Entity.ts";

type Props = {
    label: string,
    ontology: Ontology,
    value: string | null,
    onSelect: (value: string) => void,
    categoriesOnly?: boolean,
}

export default function ClassSelector({label, ontology, value, onSelect, categoriesOnly}: Props) {
    const classes: Map<string, Entity> = ontology.entities;
    const options = categoriesOnly
        ? ontology.categoryIDs.map(id => classes.get(id)).filter((c): c is Entity => c !== undefined)
        : Array.from(classes.values());

    return (
        <Selector
            label={(value && classes.get(value)?.name) || label}
            headerText=""
            content={
            options
                .map(c => ({value: c.id, label: c.label ?? "", toolTip: c.comment ?? ""}))
                .filter(c => c.label !== "")
                .sort((a, b) => a.label.localeCompare(b.label))
        }
            onClickEvent={content => onSelect(content.value)}
            searchable={true}
        />
    );
}