import type {CQDefinition} from "./CQDefinitions.ts";
import type {Ontology} from "../../ontology/Ontology.ts";
import type {GraphRelation} from "../../components/CytoscapeGraph.tsx";
import type {Entity} from "../../ontology/types/Entity.ts";
import type {CQValues} from "./CQValues.ts";
import type {CQResult} from "./CQResult.ts";

type Edge = {
    predicate: string;
    otherId: string;
    outgoing: boolean;
};

type PathStep = {
    entity: Entity;
    previous?: PathStep;
    predicate?: string;
};

const TYPE = "rdf:type";
const SUB_CLASS_OF = "rdfs:subClassOf";

export class CQExecutor {
    public executeCQ(cq: CQDefinition | null, ontology: Ontology, query: CQValues): CQResult | null {
        // TODO: Transitivity
        if (!cq || !query || !ontology) {
            return null;
        }
        switch (cq.id) {
            case "relation":
                return this.executeRelation(ontology, query);

            case "shared":
                return this.executeShared(ontology, query);

            case "distinguishing":
                return this.executeDistinguishing(ontology, query);

            case "classification":
                return this.executeClassification(ontology, query);

            default:
                return null;
        }
    }

    private executeRelation(ontology: Ontology, query: CQValues): CQResult | null {
        const subject = this.classOf(ontology, query.subject);
        if (!subject) {
            return null;
        }

        const predicates = this.predicatesOf(query);
        const relations: GraphRelation[] = [];

        for (const edge of this.edgesOf(ontology, subject, predicates)) {
            const other = ontology.entities.get(edge.otherId);
            if (!other) {
                continue;
            }
            relations.push(this.toGraphRelation(subject, other, edge));
        }

        return this.buildResult(ontology, predicates, relations, [subject]);
    }

    private executeShared(ontology: Ontology, query: CQValues): CQResult | null {
        const subjectA = this.classOf(ontology, query.subjectA);
        const subjectB = this.classOf(ontology, query.subjectB);
        if (!subjectA || !subjectB) {
            return null;
        }

        const predicates = this.predicatesOf(query);
        const relations: GraphRelation[] = [];

        for (const edge of this.edgesOf(ontology, subjectA, predicates)) {
            if (!this.hasEdge(ontology, subjectB, edge)) {
                continue;
            }

            const other = ontology.entities.get(edge.otherId);
            if (!other) {
                continue;
            }
            relations.push(this.toGraphRelation(subjectA, other, edge));
            relations.push(this.toGraphRelation(subjectB, other, edge));
        }

        return this.buildResult(ontology, predicates, relations, [subjectA, subjectB]);
    }

    private executeDistinguishing(ontology: Ontology, query: CQValues): CQResult | null {
        const subjectA = this.classOf(ontology, query.subjectA);
        const subjectB = this.classOf(ontology, query.subjectB);
        if (!subjectA || !subjectB) {
            return null;
        }

        const predicates = this.predicatesOf(query);
        const relations: GraphRelation[] = [];

        for (const [subject, counterpart] of [[subjectA, subjectB], [subjectB, subjectA]]) {
            for (const edge of this.edgesOf(ontology, subject, predicates)) {
                if (this.hasEdge(ontology, counterpart, edge)) {
                    continue;
                }

                const other = ontology.entities.get(edge.otherId);
                if (!other) {
                    continue;
                }
                relations.push(this.toGraphRelation(subject, other, edge));
            }
        }

        return this.buildResult(ontology, predicates, relations, [subjectA, subjectB]);
    }

    private executeClassification(ontology: Ontology, query: CQValues): CQResult | null {
        const subject = this.classOf(ontology, query.subject);
        const classification = this.classOf(ontology, query.class);
        if (!subject || !classification) {
            return null;
        }

        const relations = this.classificationPath(ontology, subject, classification);

        return {
            ...this.buildResult(ontology, [], relations, [subject, classification]),
            requiredRelations: [TYPE, SUB_CLASS_OF]
        };
    }

    private classificationPath(ontology: Ontology, subject: Entity, category: Entity): GraphRelation[] {
        const visited = new Set<string>([subject.id]);
        const queue: PathStep[] = [{entity: subject}];

        for (let step = queue.shift(); step; step = queue.shift()) {
            for (const relation of step.entity.relations) {
                const predicate = ontology.predicateName(relation);
                const allowed = predicate === SUB_CLASS_OF || (predicate === TYPE && !step.previous);
                const next = ontology.entities.get(relation.object.value);
                if (!allowed || !next || visited.has(next.id)) {
                    continue;
                }

                const nextStep: PathStep = {entity: next, previous: step, predicate};
                if (next.id === category.id) {
                    return this.toPath(nextStep);
                }
                visited.add(next.id);
                queue.push(nextStep);
            }
        }
        return [];
    }

    private toPath(last: PathStep): GraphRelation[] {
        const path: GraphRelation[] = [];
        for (let step = last; step.previous && step.predicate; step = step.previous) {
            path.unshift({source: step.previous.entity, target: step.entity, predicate: step.predicate});
        }
        return path;
    }

    private classOf(ontology: Ontology, value: string | string[] | undefined): Entity | undefined {
        return typeof value === "string" ? ontology.entities.get(value) : undefined;
    }

    private predicatesOf(query: CQValues): string[] {
        const value = query.predicate;
        return Array.isArray(value) ? value : [];
    }

    private edgesOf(ontology: Ontology, clazz: Entity, predicates: string[] = []): Edge[] {
        const edges: Edge[] = [
            ...clazz.relations.map(r => ({predicate: ontology.predicateName(r), otherId: r.object.value, outgoing: true})),
            ...clazz.incomingRelations.map(r => ({predicate: ontology.predicateName(r), otherId: r.subject.value, outgoing: false}))
        ];

        return predicates.length > 0 ? edges.filter(edge => predicates.includes(edge.predicate)) : edges;
    }

    private hasEdge(ontology: Ontology, clazz: Entity, edge: Edge): boolean {
        return edge.outgoing
            ? clazz.relations.some(r => ontology.predicateName(r) === edge.predicate && r.object.value === edge.otherId)
            : clazz.incomingRelations.some(r => ontology.predicateName(r) === edge.predicate && r.subject.value === edge.otherId);
    }

    private toGraphRelation(subject: Entity, other: Entity, edge: Edge): GraphRelation {
        return edge.outgoing
            ? {source: subject, target: other, predicate: edge.predicate}
            : {source: other, target: subject, predicate: edge.predicate};
    }

    private buildResult(ontology: Ontology, predicates: string[], relations: GraphRelation[],
                        focusClasses: Entity[]): CQResult {
        return {
            graphContext: {
                entities: focusClasses,
                relations,
                visibleRelations: predicates.length > 0 ? predicates : ontology.allPredicates
            }
        };
    }
}
