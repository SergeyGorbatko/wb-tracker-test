export interface TariffsBoxResponse {
    response: {
        data: TariffsBoxData;
    };
}

export interface TariffsBoxData {
    dtNextBox: string;
    dtTillMax: string;
    warehouseList: TariffsBoxWarehouse[];
}

export interface TariffsBoxWarehouse {
    boxDeliveryBase: string;
    boxDeliveryCoefExpr: string;
    boxDeliveryLiter: string;
    boxDeliveryMarketplaceBase: string;
    boxDeliveryMarketplaceCoefExpr: string;
    boxDeliveryMarketplaceLiter: string;
    boxStorageBase: string;
    boxStorageCoefExpr: string;
    boxStorageLiter: string;
    geoName: string;
    warehouseName: string;
}
