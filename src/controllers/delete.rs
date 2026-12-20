use crate::models::mrbs_participants::ActiveModel;
use axum::debug_handler;
use loco_rs::prelude::*;

#[debug_handler]
pub async fn delete_join(
    State(ctx): State<AppContext>,
    Path(id): Path<i32>,
) -> Result<Response, Response> {
    ActiveModel::delete_participant(&ctx.db, id).await
}

pub fn routes() -> Routes {
    Routes::new()
        .prefix("api/delete/")
        .add("joinroom/{id}", delete(delete_join))
}
