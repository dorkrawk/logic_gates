require "sinatra"
require "json"

set :public_folder, File.join(__dir__, "public")
set :port, 4567

get "/" do
  send_file File.join(settings.public_folder, "index.html")
end

get "/examples" do
  content_type :json
  dir = File.join(__dir__, "examples")
  files = Dir.glob(File.join(dir, "*.json")).map { |p| File.basename(p) }.sort
  files.to_json
end

get "/examples/:filename" do
  filename = File.basename(params[:filename])  # strip any path traversal
  path = File.join(__dir__, "examples", filename)
  halt 404 unless File.exist?(path) && filename.end_with?(".json")
  content_type :json
  send_file path
end
