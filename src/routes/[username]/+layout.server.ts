import type { UserData } from "$lib/customtypes";
import { adminDB } from "$lib/server/admin";
import { error } from "@sveltejs/kit";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ locals, params }) => {
    if (!locals.userID) {
        return { username: null };
    }

    const userSnap = await adminDB.collection("users").doc(locals.userID).get();
    if (!userSnap.exists) {
        throw error(404, "User not found");
    }

    const { username } = userSnap.data() as UserData;
    if (params.username !== username) {
        throw error(403, "Forbidden");
    }

    return { username };
};
