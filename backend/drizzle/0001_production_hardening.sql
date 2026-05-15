ALTER TABLE "polls" ALTER COLUMN "status" SET DEFAULT 'active';--> statement-breakpoint
CREATE INDEX "responses_poll_id_idx" ON "responses" USING btree ("poll_id");--> statement-breakpoint
CREATE INDEX "responses_option_id_idx" ON "responses" USING btree ("option_id");--> statement-breakpoint
CREATE UNIQUE INDEX "responses_poll_user_unique" ON "responses" USING btree ("poll_id","user_id");