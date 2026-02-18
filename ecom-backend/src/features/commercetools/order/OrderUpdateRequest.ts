export interface OrderUpdateAction {
    action: string;
    [key: string]: any;
}

export interface OrderUpdateRequest {
    version: number;
    actions: OrderUpdateAction[];
}
