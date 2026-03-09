class BarcodeService {
    /**
     * Generate scannable metadata for a product
     * This metadata can be used by the frontend to render Barcodes or QR codes.
     */
    static generateProductBarcodeData(product) {
        if (!product || !product.sku) {
            throw new Error("Product and SKU are required for barcode generation");
        }

        // Standard GS1-128 or simple Code 128 format could be used here.
        // For now, we return the SKU as the primary scannable content.
        return {
            sku: product.sku,
            name: product.name,
            price: product.price,
            scannableString: product.sku.toUpperCase().trim(),
            format: "CODE128", // Suggested format for labels
            printLabelUrl: `/api/v1/products/${product._id}/label` // Future endpoint for PDF labels
        };
    }

    /**
     * Validate a scanned SKU
     */
    static validateScan(scannedData, expectedSku) {
        return scannedData.trim().toUpperCase() === expectedSku.trim().toUpperCase();
    }
}

export default BarcodeService;
