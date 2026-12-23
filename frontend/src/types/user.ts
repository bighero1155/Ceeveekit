export type User = {
    id: number;
    name: string;
    /** From Google; can't be changed in the app. */
    email: string;
    created_at: string;
    updated_at: string;
};
