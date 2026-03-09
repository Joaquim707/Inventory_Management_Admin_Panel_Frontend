import Category from "../models/Categories.js";

export const createCategory = async (req, res, next) => {
    try {
        const { name, parent } = req.body;

        let level = 0;

        if (parent) {
            const parentCategory = await Category.findById(parent);

            if (!parentCategory) {
                return res.status(404).json({ message: "Parent not found" });
            }

            level = parentCategory.level + 1;
        }

        const category = await Category.create({
            name,
            parent: parent || null,
            level,
        });

        res.status(201).json({
            status: "success",
            data: category
        });

    } catch (error) {
        next(error);
    }
};

export const getAllCategories = async (req, res, next) => {
    try {
        const categories = await Category.find().populate("parent", "name");
        res.status(200).json({
            status: "success",
            count: categories.length,
            data: categories
        });
    } catch (error) {
        next(error);
    }
};

export const getCategory = async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id).populate("parent", "name");
        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }
        res.status(200).json({
            status: "success",
            data: category
        });
    } catch (error) {
        next(error);
    }
};

export const updateCategory = async (req, res, next) => {
    try {
        const { name, parent, isActive } = req.body;
        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }

        let level = category.level;
        if (parent !== undefined && parent !== category.parent?.toString()) {
            if (parent === null) {
                level = 0;
            } else {
                const parentCategory = await Category.findById(parent);
                if (!parentCategory) {
                    return res.status(404).json({ message: "Parent not found" });
                }
                level = parentCategory.level + 1;
            }
        }

        if (name !== undefined) category.name = name;
        if (parent !== undefined) category.parent = parent;
        category.level = level;
        if (isActive !== undefined) category.isActive = isActive;

        await category.save();

        res.status(200).json({
            status: "success",
            data: category
        });
    } catch (error) {
        next(error);
    }
};

export const deleteCategory = async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id);
        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }

        // Prevent deletion if it has children
        const children = await Category.find({ parent: category._id });
        if (children.length > 0) {
            return res.status(400).json({ message: "Cannot delete category with subcategories" });
        }

        await category.deleteOne();

        res.status(204).json({
            status: "success",
            data: null
        });
    } catch (error) {
        next(error);
    }
};
