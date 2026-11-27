import {useCallback, useMemo, useState} from "react";
import type {Ontology} from "../ontology/Ontology.ts";
import type {Entity} from "../ontology/types/Entity.ts";
import type {CQResult} from "../competencyQuestions/model/CQResult.ts";
import type {GraphContext} from "../components/CytoscapeGraph.tsx";
import type {GraphView} from "../components/types/GraphView.ts";
import type {BreadcrumbItem} from "../components/types/BreadcrumbItem.ts";
import {createContext} from "../assets/GraphContextBuilder.ts";

export function useGraphNavigation(ontology: Ontology | undefined, visibleRelations: string[]) {
    const [breadCrumb, setBreadCrumb] = useState<BreadcrumbItem[]>([]);

    const rootClasses = useMemo(
        () => (ontology?.rootEntitiesIDs ?? [])
            .map(id => ontology?.entities.get(id))
            .filter((c): c is Entity => c !== undefined),
        [ontology]
    );

    const currentView: GraphView = useMemo(() => breadCrumb.at(-1)?.view ?? {kind: "root"}, [breadCrumb]);

    const graphContext: GraphContext = useMemo(() => {
        if (!ontology) {
            return {entities: [], relations: [], visibleRelations};
        }

        switch (currentView.kind) {
            case "cq":
                return {
                    ...currentView.result.graphContext,
                    visibleRelations: [...new Set([...visibleRelations, ...(currentView.result.requiredRelations ?? [])])]
                };
            case "search":
                return {entities: currentView.results, relations: [], visibleRelations};
            case "class":
                return createContext([currentView.clazz], ontology, visibleRelations);
            case "root":
                return createContext(rootClasses, ontology, visibleRelations);
        }
    }, [currentView, ontology, rootClasses, visibleRelations]);

    const selectedClass = currentView.kind === "class" ? currentView.clazz : null;

    const navigateToRoot = useCallback(() => {
        setBreadCrumb([]);
    }, []);

    const navigateToClass = useCallback((clazz: Entity) => {
        setBreadCrumb(prev => [...prev, {label: clazz.name, view: {kind: "class", clazz}}]);
    }, []);

    const navigateToBreadcrumbItem = useCallback((index: number) => {
        setBreadCrumb(prev => prev.slice(0, index + 1));
    }, []);

    const showCQResult = useCallback((result: CQResult, label: string) => {
        setBreadCrumb(prev => [...prev, {label, view: {kind: "cq", result}}]);
    }, []);

    const showSearchResults = useCallback((results: Entity[] | null, term: string) => {
        setBreadCrumb(prev => {
            const withoutSearch = prev.at(-1)?.view.kind === "search" ? prev.slice(0, -1) : prev;
            return results
                ? [...withoutSearch, {label: "Search: " + term, view: {kind: "search", results}}]
                : withoutSearch;
        });
    }, []);

    return {
        graphContext,
        selectedClass,
        breadCrumb,
        showCQResult,
        showSearchResults,
        navigateToRoot,
        navigateToClass,
        navigateToBreadcrumbItem,
    };
}
