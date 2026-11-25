import type {Entity} from "../ontology/types/Entity.ts";
import type {OntologyRelation} from "../ontology/types/OntologyRelation.ts";
import type {GraphContext, GraphRelation} from "../components/CytoscapeGraph.tsx";
import type {Ontology} from "../ontology/Ontology.ts";

export const createContext = (originClasses: Entity[], ontology: Ontology, visibleRelations: string[]): GraphContext => {
    const relations: GraphRelation[] = [];
    const visiblePredicates = ontology.predicateIRIsOf(visibleRelations);

    function processRelation(relation: OntologyRelation) {
        if (!visiblePredicates.has(relation.predicate.value)) {
            return;
        }

        const source = ontology.entities.get(relation.subject.value);
        const target = ontology.entities.get(relation.object.value);

        if (!source || !target) {
            return;
        }

        relations.push({
            source,
            target,
            predicate: ontology.predicateName(relation)
        })
    }

    for (const origin of originClasses) {
        origin.relations.forEach(processRelation);
        origin.incomingRelations.forEach(processRelation);
    }

    return {entities: originClasses, relations, visibleRelations};
};