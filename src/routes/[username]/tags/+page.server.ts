import type { UserData } from "$lib/customtypes";
import { adminDB } from "$lib/server/admin";
import { error, fail, type Actions } from "@sveltejs/kit";
import { FieldValue } from "firebase-admin/firestore";

export const actions: Actions = {
    default: async ({ locals, request, params }) => {
        const uid = locals.userID;
        if (!uid) {
            throw error(401, "unauthorized");
        }

        const data = await request.formData();
        const tagNameToDelete = data.get('tagName');
        if (typeof tagNameToDelete !== 'string' || !tagNameToDelete) {
            return fail(400, { message: 'Missing tag name' });
        }

        const userRef = adminDB.collection("users").doc(uid);
        const userSnap = await userRef.get();
        if (!userSnap.exists) {
            throw error(404, "user not found");
        }

        const { username, tags } = userSnap.data() as UserData;
        if (params.username !== username) {
            throw error(401, "unauthorized");
        }

        const newTagsAfterDeletion = tags.filter(t => t !== tagNameToDelete);
        if (newTagsAfterDeletion.length === 0) {
            return fail(403, { message: 'Accounts need at least one tag' });
        }

        const FIRESTORE_BATCH_LIMIT = 500;
        let batch = adminDB.batch();
        let opCount = 0;

        batch.update(userRef, { tags: newTagsAfterDeletion });
        opCount += 1;

        const itemsSnapshot = await adminDB
            .collection("items")
            .where("uid", "==", uid)
            .where("tags", "array-contains", tagNameToDelete)
            .get();

        for (const itemDoc of itemsSnapshot.docs) {
            if (opCount >= FIRESTORE_BATCH_LIMIT) {
                await batch.commit();
                batch = adminDB.batch();
                opCount = 0;
            }
            batch.update(itemDoc.ref, {
                tags: FieldValue.arrayRemove(tagNameToDelete),
            });
            opCount += 1;
        }

        if (opCount > 0) {
            await batch.commit();
        }
        return { deletedTag: tagNameToDelete };
    }
} satisfies Actions;
