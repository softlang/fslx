import {useMemo, useState} from "react";
import type {Ontology} from "../ontology/Ontology.ts";
import type {Entity} from "../ontology/types/Entity.ts";
import Selector from "../competencyQuestions/gui/Selector.tsx";
import "./css/CategoryBrowser.css";

type Props = {
    ontology: Ontology,
    selectedClass: Entity | null,
    navigateToClass: (clazz: Entity) => void,
}

const byName = (a: Entity, b: Entity) =>
    a.name.localeCompare(b.name, undefined, {numeric: true, sensitivity: "base"});

export default function CategoryBrowser({ontology, selectedClass, navigateToClass}: Props) {
    const [category, setCategory] = useState<Entity | null>(null);

    const categories = useMemo(() => ontology.categoryIDs
            .map(id => ontology.entities.get(id))
            .filter((c): c is Entity => c !== undefined)
            .map(clazz => ({clazz, count: ontology.individualsOf(clazz).length}))
            .filter(entry => entry.count > 0)
            .sort((a, b) => b.count - a.count || byName(a.clazz, b.clazz)),
        [ontology]);

    const individuals = useMemo(
        () => category ? ontology.individualsOf(category).sort(byName) : [],
        [category, ontology]);

    const selectedIndividual = individuals.find(individual => individual === selectedClass);
    const selectedCount = categories.find(entry => entry.clazz === category)?.count ?? 0;

    const selectCategory = (id: string) => {
        setCategory(ontology.entities.get(id) ?? null);
    }

    const selectIndividual = (id: string) => {
        const individual = ontology.entities.get(id);
        if (individual) {
            navigateToClass(individual);
        }
    }

    return (
        <>
            <section className="side-bar-section">
                <div className="step-heading">
                    <span className="step">01</span>
                    <div>
                        <h2>Choose a category</h2>
                        <p>{categories.length} categories with individuals</p>
                    </div>
                </div>
                <Selector
                    label={category ? `${category.name} (${selectedCount})` : "Select a category…"}
                    headerText=""
                    content={categories.map(({clazz, count}) => ({
                        value: clazz.id,
                        label: `${clazz.name} (${count})`,
                        toolTip: clazz.comment ?? ""
                    }))}
                    onClickEvent={content => selectCategory(content.value)}
                    searchable={true}
                />
            </section>
            <section className="side-bar-section">
                <div className="step-heading">
                    <span className="step">02</span>
                    <div>
                        <h2>Choose an individual</h2>
                        <p>{category
                            ? `${individuals.length} individuals of ${category.name}`
                            : "Select a category first"}</p>
                    </div>
                </div>
                {category
                    ? <Selector
                        label={selectedIndividual?.name ?? "Select an individual…"}
                        headerText=""
                        content={individuals.map(individual => ({
                            value: individual.id,
                            label: individual.name,
                            toolTip: individual.comment ?? ""
                        }))}
                        onClickEvent={content => selectIndividual(content.value)}
                        searchable={true}
                    />
                    : <p className="step-note">Individuals appear here after category selection.</p>
                }
            </section>
        </>
    );
}
