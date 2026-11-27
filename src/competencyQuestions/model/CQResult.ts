import type {GraphContext} from "../../components/CytoscapeGraph.tsx";

export type CQResult = {
    graphContext: GraphContext;
    requiredRelations?: string[];
};