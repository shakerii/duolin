-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "readAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Notification_userId_channel_readAt_createdAt_idx" ON "Notification"("userId", "channel", "readAt", "createdAt");
